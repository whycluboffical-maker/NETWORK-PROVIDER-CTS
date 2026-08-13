import { Injectable } from '@nestjs/common';

@Injectable()
export class NetworkService {
  analyzeCoverage() {
    const totalMembers = 1000;
    const coveredMembers = 963;

    const coveragePercentage =
      (coveredMembers / totalMembers) * 100;

    const complianceTarget = 95;

    return {
      totalMembers,
      coveredMembers,
      uncoveredMembers: totalMembers - coveredMembers,
      coveragePercentage: Number(coveragePercentage.toFixed(2)),
      complianceTarget,
      compliant: coveragePercentage >= complianceTarget,
    };
  }

  calculateCoverage(
    totalMembers: number,
    coveredMembers: number,
  ) {
    const coveragePercentage =
      (coveredMembers / totalMembers) * 100;

    const complianceTarget = 95;

    return {
      totalMembers,
      coveredMembers,
      uncoveredMembers: totalMembers - coveredMembers,
      coveragePercentage: Number(coveragePercentage.toFixed(2)),
      complianceTarget,
      compliant: coveragePercentage >= complianceTarget,
    };
  }
}