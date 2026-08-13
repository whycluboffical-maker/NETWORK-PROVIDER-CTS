-- CreateTable
CREATE TABLE "ProviderNetworkOptimization" (
    "id" SERIAL NOT NULL,
    "specialtyEnc" INTEGER NOT NULL,
    "ruralUrbanCode" DOUBLE PRECISION NOT NULL,
    "providerCity" TEXT NOT NULL,
    "providerState" TEXT NOT NULL,
    "totalBeneficiaries" DOUBLE PRECISION NOT NULL,
    "totalServices" DOUBLE PRECISION NOT NULL,
    "paymentPerBeneficiary" DOUBLE PRECISION NOT NULL,
    "servicesPerBeneficiary" DOUBLE PRECISION NOT NULL,
    "costPerService" DOUBLE PRECISION NOT NULL,
    "distanceToNearestHospitalMiles" DOUBLE PRECISION NOT NULL,
    "driveTimeMinutesEst" DOUBLE PRECISION NOT NULL,
    "accessWithin30min" INTEGER NOT NULL,
    "nearestHospitalQualityRating" DOUBLE PRECISION NOT NULL,
    "erEnc" INTEGER NOT NULL,
    "typeEnc" INTEGER NOT NULL,
    "nearestFacilityName" TEXT NOT NULL,
    "nearestHospitalType" TEXT NOT NULL,
    "nearestHospitalHasEr" TEXT NOT NULL,
    "actualStatus" TEXT NOT NULL,
    "predictedStatus" TEXT NOT NULL,
    "predictionConfidence" DOUBLE PRECISION NOT NULL,
    "probGapRisk" DOUBLE PRECISION NOT NULL,
    "probRetain" DOUBLE PRECISION NOT NULL,
    "probReview" DOUBLE PRECISION NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProviderNetworkOptimization_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ProviderNetworkOptimization_providerState_idx" ON "ProviderNetworkOptimization"("providerState");

-- CreateIndex
CREATE INDEX "ProviderNetworkOptimization_accessWithin30min_idx" ON "ProviderNetworkOptimization"("accessWithin30min");

-- CreateIndex
CREATE INDEX "ProviderNetworkOptimization_actualStatus_idx" ON "ProviderNetworkOptimization"("actualStatus");

-- CreateIndex
CREATE INDEX "ProviderNetworkOptimization_predictedStatus_idx" ON "ProviderNetworkOptimization"("predictedStatus");

-- CreateIndex
CREATE INDEX "ProviderNetworkOptimization_nearestHospitalQualityRating_idx" ON "ProviderNetworkOptimization"("nearestHospitalQualityRating");

-- CreateIndex
CREATE INDEX "ProviderNetworkOptimization_costPerService_idx" ON "ProviderNetworkOptimization"("costPerService");

-- CreateIndex
CREATE INDEX "ProviderNetworkOptimization_driveTimeMinutesEst_idx" ON "ProviderNetworkOptimization"("driveTimeMinutesEst");
