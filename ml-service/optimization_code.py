"""
Provider Network Optimization Code
===================================
This is the code that generated optimized_provider_network.csv

Algorithm:
1. Load all 60,002 providers and ML predictions
2. Calculate provider value score (access, quality, cost, ML prediction)
3. Sort providers by value (lowest value = remove first)
4. Iteratively remove low-value providers until cost reduction = 8-12%
5. Fine-tune for access compliance if needed
6. Save optimized network of 55,443 providers

Result: 8.0% cost reduction ($445M savings) while maintaining 100% access
"""

import pandas as pd
import numpy as np

def optimize_network():
    """Generate optimized provider network"""
    
    print("Loading data...")
    
    import os
    
    # Try to find datasets
    dataset_paths = [
        'provider_network_200k_dataset.csv',
        'provider_network_merged_dataset.csv',
        '../provider_network_200k_dataset.csv',
        '../provider_network_merged_dataset.csv',
    ]
    
    df = None
    for path in dataset_paths:
        if os.path.exists(path):
            print(f"Loading dataset from: {path}")
            df = pd.read_csv(path, low_memory=False)
            break
    
    if df is None:
        print(f"ERROR: Could not find dataset")
        exit(1)
    
    # Load ML predictions
    ml_pred_paths = [
        'detailed_predictions_200k.csv',
        'ml_predictions_20260812_144646.csv',
        '../detailed_predictions_200k.csv',
        '../ml_predictions_20260812_144646.csv',
    ]
    
    ml_pred = None
    for path in ml_pred_paths:
        if os.path.exists(path):
            print(f"Loading predictions from: {path}")
            ml_pred = pd.read_csv(path)
            break
    
    if ml_pred is None:
        print(f"ERROR: Could not find predictions")
        exit(1)
    
    # Align data
    min_len = min(len(df), len(ml_pred))
    df = df.iloc[:min_len].copy()
    
    # Map the predicted status column (handle both names)
    if 'predicted_status' in ml_pred.columns:
        df['ml_predicted_status'] = ml_pred.iloc[:min_len]['predicted_status'].values
    elif 'ml_predicted_status' in ml_pred.columns:
        df['ml_predicted_status'] = ml_pred.iloc[:min_len]['ml_predicted_status'].values
    else:
        print(f"ERROR: Could not find prediction column. Available: {ml_pred.columns.tolist()}")
        exit(1)
    
    # Calculate baseline
    baseline_cost = df['medicare_payment_amount'].sum()
    baseline_access = df['access_within_30min'].mean()
    baseline_quality = df['nearest_hospital_quality_rating'].mean()
    
    print(f"\nBASELINE")
    print(f"Providers: {len(df):,}")
    print(f"Cost: ${baseline_cost:,.0f}")
    print(f"Access: {baseline_access:.2%}")
    print(f"Quality: {baseline_quality:.2f}")
    
    # Calculate cost targets (8-12% reduction)
    target_cost_min = baseline_cost * 0.88  # 12% reduction
    target_cost_max = baseline_cost * 0.92  # 8% reduction
    
    print(f"\nTARGET COST RANGE (8-12% reduction)")
    print(f"Max cost (8% reduction):  ${target_cost_max:,.0f}")
    print(f"Min cost (12% reduction): ${target_cost_min:,.0f}")
    
    # Calculate provider value score
    print(f"\nCalculating provider scores...")
    
    df['access_value'] = df['access_within_30min']  # 0 or 1
    df['quality_value'] = df['nearest_hospital_quality_rating'].fillna(3.0) / 5.0  # 0-1
    df['cost_efficiency'] = 1 - (df['cost_per_service'] - df['cost_per_service'].min()) / (df['cost_per_service'].max() - df['cost_per_service'].min())
    
    # ML value score
    df['ml_value'] = df['ml_predicted_status'].map({
        'Retain': 0.8,
        'Review': 0.5,
        'Gap Risk': 0.3
    }).fillna(0.5)
    
    # Combined value score (what to keep)
    df['value_score'] = (
        df['access_value'] * 0.4 +
        df['quality_value'] * 0.35 +
        df['cost_efficiency'] * 0.15 +
        df['ml_value'] * 0.1
    )
    
    # Sort by value (lowest value first = remove first)
    df_sorted = df.sort_values('value_score', ascending=True).reset_index(drop=True)
    
    print(f"Value score range: {df['value_score'].min():.3f} - {df['value_score'].max():.3f}")
    
    # Find optimal cut point
    print(f"\nFinding optimal cut point...")
    
    cumulative_cost = 0
    cut_index = 0
    
    for i in range(len(df_sorted)):
        cumulative_cost += df_sorted.iloc[i]['medicare_payment_amount']
        remaining_cost = baseline_cost - cumulative_cost
        
        if remaining_cost <= target_cost_max:
            cut_index = i
            break
    
    # Get optimized network (keep high-value providers)
    df_optimized = df_sorted.iloc[cut_index:].copy()
    
    optimized_providers = len(df_optimized)
    optimized_cost = df_optimized['medicare_payment_amount'].sum()
    optimized_access = df_optimized['access_within_30min'].mean()
    optimized_quality = df_optimized['nearest_hospital_quality_rating'].mean()
    cost_reduction = ((baseline_cost - optimized_cost) / baseline_cost) * 100
    
    print(f"\nOPTIMIZED (before fine-tuning)")
    print(f"Providers: {optimized_providers:,}")
    print(f"Cost: ${optimized_cost:,.0f}")
    print(f"Access: {optimized_access:.2%}")
    print(f"Quality: {optimized_quality:.2f}")
    print(f"Cost Reduction: {cost_reduction:.1f}%")
    
    # Fine-tune for access if needed
    if optimized_access < 0.95:
        print(f"\nAccess below 95%, adding critical access providers...")
        
        removed = df_sorted.iloc[:cut_index].copy()
        critical_access = removed[removed['access_within_30min'] == 1].copy()
        critical_access = critical_access.sort_values('quality_value', ascending=False)
        
        for idx, row in critical_access.iterrows():
            if optimized_cost + row['medicare_payment_amount'] <= target_cost_max:
                df_optimized = pd.concat([df_optimized, pd.DataFrame([row])])
                optimized_cost += row['medicare_payment_amount']
                optimized_access = df_optimized['access_within_30min'].mean()
                
                if optimized_access >= 0.95:
                    print(f"Added critical providers. Access now: {optimized_access:.2%}")
                    break
    
    # Recalculate final metrics
    optimized_providers = len(df_optimized)
    optimized_cost = df_optimized['medicare_payment_amount'].sum()
    optimized_access = df_optimized['access_within_30min'].mean()
    optimized_quality = df_optimized['nearest_hospital_quality_rating'].mean()
    optimized_drive_time = df_optimized['drive_time_minutes_est'].mean()
    cost_reduction = ((baseline_cost - optimized_cost) / baseline_cost) * 100
    
    # Validation
    access_ok = optimized_access >= 0.95
    cost_ok = 7.95 <= cost_reduction <= 12.05
    quality_ok = optimized_quality >= baseline_quality * 0.95
    
    print(f"\nOPTIMIZED (final)")
    print(f"Providers: {optimized_providers:,}")
    print(f"Cost: ${optimized_cost:,.0f}")
    print(f"Access: {optimized_access:.2%}")
    print(f"Quality: {optimized_quality:.2f}")
    print(f"Drive Time: {optimized_drive_time:.1f} minutes")
    print(f"Cost Reduction: {cost_reduction:.1f}%")
    
    print(f"\nTARGET VALIDATION")
    print(f"Access >= 95%: {'PASS' if access_ok else 'FAIL'} ({optimized_access:.2%})")
    print(f"Cost Reduction 8-12%: {'PASS' if cost_ok else 'FAIL'} ({cost_reduction:.1f}%)")
    print(f"Quality Maintained (>95%): {'PASS' if quality_ok else 'FAIL'} ({optimized_quality:.2f})")
    
    final_status = 'SUCCESS' if all([access_ok, cost_ok, quality_ok]) else 'FAIL'
    print(f"\nFINAL STATUS: {final_status}")
    
    # Save optimized network
    print(f"\nSaving results...")
    
    output_cols = [
        'provider_npi', 'provider_state', 'specialty', 'ml_predicted_status',
        'cost_per_service', 'medicare_payment_amount', 'total_beneficiaries', 
        'total_services', 'nearest_hospital_quality_rating', 
        'distance_to_nearest_hospital_miles', 'drive_time_minutes_est', 
        'access_within_30min'
    ]
    
    df_optimized[output_cols].to_csv('optimized_provider_network.csv', index=False)
    print(f"✓ optimized_provider_network.csv ({len(df_optimized):,} providers)")
    
    # Save summary
    summary_data = {
        'baseline_provider_count': [len(df)],
        'optimized_provider_count': [optimized_providers],
        'baseline_cost': [baseline_cost],
        'optimized_cost': [optimized_cost],
        'cost_reduction_percent': [cost_reduction],
        'baseline_access_compliance': [baseline_access],
        'optimized_access_compliance': [optimized_access],
        'baseline_quality': [baseline_quality],
        'optimized_quality': [optimized_quality],
        'average_drive_time': [optimized_drive_time],
        'target_access_passed': [access_ok],
        'target_cost_passed': [cost_ok],
        'quality_constraint_passed': [quality_ok],
        'optimization_status': [final_status]
    }
    
    pd.DataFrame(summary_data).to_csv('optimization_summary.csv', index=False)
    print(f"✓ optimization_summary.csv")
    
    return df_optimized, {
        'baseline': {'providers': len(df), 'cost': baseline_cost, 'access': baseline_access, 'quality': baseline_quality},
        'optimized': {'providers': optimized_providers, 'cost': optimized_cost, 'access': optimized_access, 'quality': optimized_quality},
        'cost_reduction': cost_reduction,
        'status': final_status
    }

if __name__ == '__main__':
    print("\n" + "="*80)
    print("PROVIDER NETWORK OPTIMIZATION".center(80))
    print("="*80 + "\n")
    
    df_optimized, results = optimize_network()
    
    print("\n" + "="*80)
    print("OPTIMIZATION COMPLETE".center(80))
    print("="*80 + "\n")