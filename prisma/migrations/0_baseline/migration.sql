-- CreateEnum
CREATE TYPE "Role" AS ENUM ('ADMINISTRATOR', 'COMPLAINT_REVIEWER', 'INVESTIGATOR', 'QUALITY_APPROVER', 'READONLY_AUDITOR');

-- CreateEnum
CREATE TYPE "SourceType" AS ENUM ('MANUAL', 'EMAIL', 'CSV_IMPORT', 'DOCUMENT_UPLOAD', 'API_INTEGRATION');

-- CreateEnum
CREATE TYPE "ComplaintStatus" AS ENUM ('RECEIVED', 'AWAITING_EXTRACTION', 'EXTRACTION_COMPLETE', 'TRIAGE_REVIEW', 'UNDER_ASSESSMENT', 'INVESTIGATION_REQUIRED', 'UNDER_INVESTIGATION', 'CAPA_IN_PROGRESS', 'AWAITING_VERIFICATION', 'AWAITING_APPROVAL', 'CLOSED', 'REOPENED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "Priority" AS ENUM ('CRITICAL', 'HIGH', 'MEDIUM', 'LOW');

-- CreateEnum
CREATE TYPE "ExtractionReviewStatus" AS ENUM ('PENDING', 'ACCEPTED', 'CORRECTED', 'REJECTED');

-- CreateEnum
CREATE TYPE "RelationshipType" AS ENUM ('CONFIRMED_DUPLICATE', 'POSSIBLE_DUPLICATE', 'RELATED_COMPLAINT', 'SIMILAR_PROBLEM_DISTINCT_CASE', 'UNRELATED');

-- CreateEnum
CREATE TYPE "RelationshipReviewStatus" AS ENUM ('PROPOSED_BY_SYSTEM', 'CONFIRMED_BY_REVIEWER', 'REJECTED_BY_REVIEWER', 'DEFERRED');

-- CreateEnum
CREATE TYPE "InvestigationStatus" AS ENUM ('PLANNED', 'IN_PROGRESS', 'PENDING_APPROVAL', 'COMPLETED', 'REOPENED');

-- CreateEnum
CREATE TYPE "TaskStatus" AS ENUM ('PENDING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "HypothesisStatus" AS ENUM ('PROPOSED_HYPOTHESIS', 'UNDER_TESTING', 'VERIFIED_FINDING', 'DISPROVEN_REJECTED');

-- CreateEnum
CREATE TYPE "CapaStatus" AS ENUM ('PROPOSED', 'UNDER_REVIEW', 'APPROVED', 'IN_PROGRESS', 'IMPLEMENTED', 'EFFECTIVENESS_REVIEW', 'VERIFIED_EFFECTIVE', 'INEFFECTIVE_REOPENED', 'CLOSED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "ApprovalDecision" AS ENUM ('APPROVED', 'REJECTED', 'CHANGES_REQUESTED');

-- CreateTable
CREATE TABLE "Organization" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "industry" TEXT NOT NULL DEFAULT 'Medical Devices & Quality Operations',
    "settings" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Organization_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "title" TEXT,
    "department" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OrganizationMembership" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "role" "Role" NOT NULL DEFAULT 'COMPLAINT_REVIEWER',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OrganizationMembership_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Complaint" (
    "id" TEXT NOT NULL,
    "complaintNumber" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "sourceType" "SourceType" NOT NULL DEFAULT 'MANUAL',
    "externalReference" TEXT,
    "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "occurredAt" TIMESTAMP(3),
    "complainantName" TEXT,
    "complainantContact" TEXT,
    "complainantType" TEXT,
    "productName" TEXT NOT NULL,
    "productCode" TEXT,
    "lotNumber" TEXT,
    "serialNumber" TEXT,
    "expirationDate" TIMESTAMP(3),
    "originalDescription" TEXT NOT NULL,
    "normalizedDescription" TEXT,
    "category" TEXT NOT NULL DEFAULT 'Product Defect',
    "reportedImpact" TEXT,
    "status" "ComplaintStatus" NOT NULL DEFAULT 'RECEIVED',
    "priority" "Priority" NOT NULL DEFAULT 'MEDIUM',
    "assignedToId" TEXT,
    "dueDate" TIMESTAMP(3),
    "isOverdue" BOOLEAN NOT NULL DEFAULT false,
    "isSafetyCritical" BOOLEAN NOT NULL DEFAULT false,
    "isReportable" BOOLEAN NOT NULL DEFAULT false,
    "closureRationale" TEXT,
    "closedAt" TIMESTAMP(3),
    "closedById" TEXT,
    "reopenedAt" TIMESTAMP(3),
    "reopenedById" TEXT,
    "reopenRationale" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Complaint_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ComplaintSource" (
    "id" TEXT NOT NULL,
    "complaintId" TEXT NOT NULL,
    "sourceSystem" TEXT NOT NULL DEFAULT 'web_intake',
    "externalId" TEXT,
    "rawPayload" TEXT,
    "contentHash" TEXT NOT NULL,
    "ingestedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ComplaintSource_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ComplaintAttachment" (
    "id" TEXT NOT NULL,
    "complaintId" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "fileSize" INTEGER NOT NULL,
    "mimeType" TEXT NOT NULL,
    "storageKey" TEXT NOT NULL,
    "fileHash" TEXT NOT NULL,
    "uploadedById" TEXT,
    "isEvidence" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ComplaintAttachment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ComplaintExtraction" (
    "id" TEXT NOT NULL,
    "complaintId" TEXT NOT NULL,
    "schemaVersion" TEXT NOT NULL DEFAULT 'v1.0',
    "extractionMethod" TEXT NOT NULL DEFAULT 'AI_ASSISTED',
    "extractedFields" JSONB NOT NULL,
    "confidence" DOUBLE PRECISION,
    "missingFields" JSONB,
    "reviewStatus" "ExtractionReviewStatus" NOT NULL DEFAULT 'PENDING',
    "reviewedById" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "corrections" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ComplaintExtraction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RiskAssessment" (
    "id" TEXT NOT NULL,
    "complaintId" TEXT NOT NULL,
    "assessmentVersion" INTEGER NOT NULL DEFAULT 1,
    "appliedRules" JSONB NOT NULL,
    "factorsConsidered" JSONB NOT NULL,
    "suggestedPriority" "Priority" NOT NULL DEFAULT 'MEDIUM',
    "suggestedCategory" TEXT,
    "confidence" DOUBLE PRECISION,
    "rationale" TEXT NOT NULL,
    "missingInformation" JSONB,
    "aiModelMetadata" JSONB,
    "isHumanOverridden" BOOLEAN NOT NULL DEFAULT false,
    "finalPriority" "Priority" NOT NULL DEFAULT 'MEDIUM',
    "overrideRationale" TEXT,
    "reviewedById" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RiskAssessment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ComplaintRelationship" (
    "id" TEXT NOT NULL,
    "sourceComplaintId" TEXT NOT NULL,
    "targetComplaintId" TEXT NOT NULL,
    "relationshipType" "RelationshipType" NOT NULL DEFAULT 'POSSIBLE_DUPLICATE',
    "matchingCriteria" JSONB NOT NULL,
    "similarityScore" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "rationale" TEXT NOT NULL,
    "reviewStatus" "RelationshipReviewStatus" NOT NULL DEFAULT 'PROPOSED_BY_SYSTEM',
    "reviewedById" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ComplaintRelationship_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Investigation" (
    "id" TEXT NOT NULL,
    "investigationNumber" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "complaintId" TEXT NOT NULL,
    "leadInvestigatorId" TEXT NOT NULL,
    "status" "InvestigationStatus" NOT NULL DEFAULT 'PLANNED',
    "scope" TEXT NOT NULL,
    "issueStatement" TEXT NOT NULL,
    "investigationPlan" TEXT NOT NULL,
    "targetCompletionDate" TIMESTAMP(3),
    "summaryOfFindings" TEXT,
    "rootCauseMethod" TEXT,
    "rootCauseConclusion" TEXT,
    "isRootCauseIdentified" BOOLEAN NOT NULL DEFAULT false,
    "capaRequired" BOOLEAN NOT NULL DEFAULT false,
    "capaJustification" TEXT,
    "completedAt" TIMESTAMP(3),
    "approvedById" TEXT,
    "approvedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Investigation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InvestigationTask" (
    "id" TEXT NOT NULL,
    "investigationId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "assignedToId" TEXT NOT NULL,
    "dueDate" TIMESTAMP(3),
    "status" "TaskStatus" NOT NULL DEFAULT 'PENDING',
    "findingsNotes" TEXT,
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "InvestigationTask_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InvestigationEvidence" (
    "id" TEXT NOT NULL,
    "investigationId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "evidenceType" TEXT NOT NULL DEFAULT 'LAB_TEST',
    "fileAttachmentId" TEXT,
    "description" TEXT NOT NULL,
    "fileHash" TEXT,
    "uploadedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "InvestigationEvidence_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RootCauseHypothesis" (
    "id" TEXT NOT NULL,
    "investigationId" TEXT NOT NULL,
    "method" TEXT NOT NULL DEFAULT 'FIVE_WHYS',
    "category" TEXT,
    "statement" TEXT NOT NULL,
    "stepLevel" INTEGER,
    "status" "HypothesisStatus" NOT NULL DEFAULT 'PROPOSED_HYPOTHESIS',
    "supportingEvidence" TEXT,
    "isAiSuggested" BOOLEAN NOT NULL DEFAULT false,
    "verifiedById" TEXT,
    "verifiedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RootCauseHypothesis_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Capa" (
    "id" TEXT NOT NULL,
    "capaNumber" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "problemStatement" TEXT NOT NULL,
    "identifiedRootCause" TEXT NOT NULL,
    "correctiveActionPlan" TEXT NOT NULL,
    "preventiveActionPlan" TEXT,
    "leadOwnerId" TEXT NOT NULL,
    "targetCompletionDate" TIMESTAMP(3),
    "status" "CapaStatus" NOT NULL DEFAULT 'PROPOSED',
    "priority" "Priority" NOT NULL DEFAULT 'HIGH',
    "implementationEvidenceSummary" TEXT,
    "effectivenessCriteria" TEXT NOT NULL,
    "effectivenessReviewDate" TIMESTAMP(3),
    "effectivenessResults" TEXT,
    "isEffective" BOOLEAN,
    "approvedById" TEXT,
    "approvedAt" TIMESTAMP(3),
    "closedById" TEXT,
    "closedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Capa_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CapaComplaintLink" (
    "id" TEXT NOT NULL,
    "capaId" TEXT NOT NULL,
    "complaintId" TEXT NOT NULL,
    "investigationId" TEXT,
    "linkedById" TEXT,
    "linkedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CapaComplaintLink_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CapaEvidence" (
    "id" TEXT NOT NULL,
    "capaId" TEXT NOT NULL,
    "phase" TEXT NOT NULL DEFAULT 'IMPLEMENTATION',
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "storageKey" TEXT,
    "fileHash" TEXT,
    "submittedById" TEXT,
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CapaEvidence_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ApprovalRecord" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "approverId" TEXT NOT NULL,
    "signatureMeaning" TEXT NOT NULL,
    "decision" "ApprovalDecision" NOT NULL DEFAULT 'APPROVED',
    "rationale" TEXT NOT NULL,
    "signedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ApprovalRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditEvent" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "actorId" TEXT,
    "actorEmail" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "previousState" JSONB,
    "newState" JSONB,
    "reason" TEXT,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AiAnalysisRun" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "complaintId" TEXT,
    "task" TEXT NOT NULL,
    "provider" TEXT NOT NULL DEFAULT 'mock',
    "model" TEXT NOT NULL DEFAULT 'mock-deterministic-v1',
    "promptTokens" INTEGER,
    "completionTokens" INTEGER,
    "latencyMs" INTEGER,
    "groundedCitations" JSONB,
    "status" TEXT NOT NULL DEFAULT 'SUCCESS',
    "rawOutput" TEXT,
    "parsedOutput" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AiAnalysisRun_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RegulatoryApplicability" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "standardName" TEXT NOT NULL,
    "industryScope" TEXT NOT NULL,
    "officialReference" TEXT NOT NULL,
    "reviewDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "applicableClauses" JSONB NOT NULL,
    "complianceOwner" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RegulatoryApplicability_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Organization_slug_key" ON "Organization"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "OrganizationMembership_organizationId_idx" ON "OrganizationMembership"("organizationId");

-- CreateIndex
CREATE INDEX "OrganizationMembership_userId_idx" ON "OrganizationMembership"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "OrganizationMembership_organizationId_userId_key" ON "OrganizationMembership"("organizationId", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "Complaint_complaintNumber_key" ON "Complaint"("complaintNumber");

-- CreateIndex
CREATE INDEX "Complaint_organizationId_idx" ON "Complaint"("organizationId");

-- CreateIndex
CREATE INDEX "Complaint_status_idx" ON "Complaint"("status");

-- CreateIndex
CREATE INDEX "Complaint_priority_idx" ON "Complaint"("priority");

-- CreateIndex
CREATE INDEX "Complaint_category_idx" ON "Complaint"("category");

-- CreateIndex
CREATE INDEX "Complaint_productName_idx" ON "Complaint"("productName");

-- CreateIndex
CREATE INDEX "Complaint_lotNumber_idx" ON "Complaint"("lotNumber");

-- CreateIndex
CREATE INDEX "Complaint_receivedAt_idx" ON "Complaint"("receivedAt");

-- CreateIndex
CREATE UNIQUE INDEX "ComplaintSource_complaintId_key" ON "ComplaintSource"("complaintId");

-- CreateIndex
CREATE INDEX "ComplaintSource_contentHash_idx" ON "ComplaintSource"("contentHash");

-- CreateIndex
CREATE INDEX "ComplaintAttachment_complaintId_idx" ON "ComplaintAttachment"("complaintId");

-- CreateIndex
CREATE INDEX "ComplaintExtraction_complaintId_idx" ON "ComplaintExtraction"("complaintId");

-- CreateIndex
CREATE INDEX "ComplaintExtraction_reviewStatus_idx" ON "ComplaintExtraction"("reviewStatus");

-- CreateIndex
CREATE INDEX "RiskAssessment_complaintId_idx" ON "RiskAssessment"("complaintId");

-- CreateIndex
CREATE INDEX "ComplaintRelationship_sourceComplaintId_idx" ON "ComplaintRelationship"("sourceComplaintId");

-- CreateIndex
CREATE INDEX "ComplaintRelationship_targetComplaintId_idx" ON "ComplaintRelationship"("targetComplaintId");

-- CreateIndex
CREATE UNIQUE INDEX "ComplaintRelationship_sourceComplaintId_targetComplaintId_key" ON "ComplaintRelationship"("sourceComplaintId", "targetComplaintId");

-- CreateIndex
CREATE UNIQUE INDEX "Investigation_investigationNumber_key" ON "Investigation"("investigationNumber");

-- CreateIndex
CREATE INDEX "Investigation_organizationId_idx" ON "Investigation"("organizationId");

-- CreateIndex
CREATE INDEX "Investigation_complaintId_idx" ON "Investigation"("complaintId");

-- CreateIndex
CREATE INDEX "Investigation_status_idx" ON "Investigation"("status");

-- CreateIndex
CREATE INDEX "InvestigationTask_investigationId_idx" ON "InvestigationTask"("investigationId");

-- CreateIndex
CREATE INDEX "InvestigationTask_assignedToId_idx" ON "InvestigationTask"("assignedToId");

-- CreateIndex
CREATE INDEX "InvestigationEvidence_investigationId_idx" ON "InvestigationEvidence"("investigationId");

-- CreateIndex
CREATE INDEX "RootCauseHypothesis_investigationId_idx" ON "RootCauseHypothesis"("investigationId");

-- CreateIndex
CREATE INDEX "RootCauseHypothesis_status_idx" ON "RootCauseHypothesis"("status");

-- CreateIndex
CREATE UNIQUE INDEX "Capa_capaNumber_key" ON "Capa"("capaNumber");

-- CreateIndex
CREATE INDEX "Capa_organizationId_idx" ON "Capa"("organizationId");

-- CreateIndex
CREATE INDEX "Capa_status_idx" ON "Capa"("status");

-- CreateIndex
CREATE INDEX "CapaComplaintLink_capaId_idx" ON "CapaComplaintLink"("capaId");

-- CreateIndex
CREATE INDEX "CapaComplaintLink_complaintId_idx" ON "CapaComplaintLink"("complaintId");

-- CreateIndex
CREATE UNIQUE INDEX "CapaComplaintLink_capaId_complaintId_key" ON "CapaComplaintLink"("capaId", "complaintId");

-- CreateIndex
CREATE INDEX "CapaEvidence_capaId_idx" ON "CapaEvidence"("capaId");

-- CreateIndex
CREATE INDEX "ApprovalRecord_organizationId_idx" ON "ApprovalRecord"("organizationId");

-- CreateIndex
CREATE INDEX "ApprovalRecord_entityType_entityId_idx" ON "ApprovalRecord"("entityType", "entityId");

-- CreateIndex
CREATE INDEX "AuditEvent_organizationId_idx" ON "AuditEvent"("organizationId");

-- CreateIndex
CREATE INDEX "AuditEvent_entityType_entityId_idx" ON "AuditEvent"("entityType", "entityId");

-- CreateIndex
CREATE INDEX "AuditEvent_action_idx" ON "AuditEvent"("action");

-- CreateIndex
CREATE INDEX "AuditEvent_createdAt_idx" ON "AuditEvent"("createdAt");

-- CreateIndex
CREATE INDEX "AiAnalysisRun_organizationId_idx" ON "AiAnalysisRun"("organizationId");

-- CreateIndex
CREATE INDEX "AiAnalysisRun_complaintId_idx" ON "AiAnalysisRun"("complaintId");

-- CreateIndex
CREATE INDEX "RegulatoryApplicability_organizationId_idx" ON "RegulatoryApplicability"("organizationId");

-- AddForeignKey
ALTER TABLE "OrganizationMembership" ADD CONSTRAINT "OrganizationMembership_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrganizationMembership" ADD CONSTRAINT "OrganizationMembership_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Complaint" ADD CONSTRAINT "Complaint_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Complaint" ADD CONSTRAINT "Complaint_assignedToId_fkey" FOREIGN KEY ("assignedToId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Complaint" ADD CONSTRAINT "Complaint_closedById_fkey" FOREIGN KEY ("closedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Complaint" ADD CONSTRAINT "Complaint_reopenedById_fkey" FOREIGN KEY ("reopenedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ComplaintSource" ADD CONSTRAINT "ComplaintSource_complaintId_fkey" FOREIGN KEY ("complaintId") REFERENCES "Complaint"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ComplaintAttachment" ADD CONSTRAINT "ComplaintAttachment_complaintId_fkey" FOREIGN KEY ("complaintId") REFERENCES "Complaint"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ComplaintExtraction" ADD CONSTRAINT "ComplaintExtraction_complaintId_fkey" FOREIGN KEY ("complaintId") REFERENCES "Complaint"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RiskAssessment" ADD CONSTRAINT "RiskAssessment_complaintId_fkey" FOREIGN KEY ("complaintId") REFERENCES "Complaint"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ComplaintRelationship" ADD CONSTRAINT "ComplaintRelationship_sourceComplaintId_fkey" FOREIGN KEY ("sourceComplaintId") REFERENCES "Complaint"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ComplaintRelationship" ADD CONSTRAINT "ComplaintRelationship_targetComplaintId_fkey" FOREIGN KEY ("targetComplaintId") REFERENCES "Complaint"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Investigation" ADD CONSTRAINT "Investigation_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Investigation" ADD CONSTRAINT "Investigation_complaintId_fkey" FOREIGN KEY ("complaintId") REFERENCES "Complaint"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Investigation" ADD CONSTRAINT "Investigation_leadInvestigatorId_fkey" FOREIGN KEY ("leadInvestigatorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Investigation" ADD CONSTRAINT "Investigation_approvedById_fkey" FOREIGN KEY ("approvedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InvestigationTask" ADD CONSTRAINT "InvestigationTask_investigationId_fkey" FOREIGN KEY ("investigationId") REFERENCES "Investigation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InvestigationTask" ADD CONSTRAINT "InvestigationTask_assignedToId_fkey" FOREIGN KEY ("assignedToId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InvestigationEvidence" ADD CONSTRAINT "InvestigationEvidence_investigationId_fkey" FOREIGN KEY ("investigationId") REFERENCES "Investigation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RootCauseHypothesis" ADD CONSTRAINT "RootCauseHypothesis_investigationId_fkey" FOREIGN KEY ("investigationId") REFERENCES "Investigation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Capa" ADD CONSTRAINT "Capa_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Capa" ADD CONSTRAINT "Capa_leadOwnerId_fkey" FOREIGN KEY ("leadOwnerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Capa" ADD CONSTRAINT "Capa_approvedById_fkey" FOREIGN KEY ("approvedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Capa" ADD CONSTRAINT "Capa_closedById_fkey" FOREIGN KEY ("closedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CapaComplaintLink" ADD CONSTRAINT "CapaComplaintLink_capaId_fkey" FOREIGN KEY ("capaId") REFERENCES "Capa"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CapaComplaintLink" ADD CONSTRAINT "CapaComplaintLink_complaintId_fkey" FOREIGN KEY ("complaintId") REFERENCES "Complaint"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CapaComplaintLink" ADD CONSTRAINT "CapaComplaintLink_investigationId_fkey" FOREIGN KEY ("investigationId") REFERENCES "Investigation"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CapaEvidence" ADD CONSTRAINT "CapaEvidence_capaId_fkey" FOREIGN KEY ("capaId") REFERENCES "Capa"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ApprovalRecord" ADD CONSTRAINT "ApprovalRecord_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ApprovalRecord" ADD CONSTRAINT "ApprovalRecord_approverId_fkey" FOREIGN KEY ("approverId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditEvent" ADD CONSTRAINT "AuditEvent_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditEvent" ADD CONSTRAINT "AuditEvent_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AiAnalysisRun" ADD CONSTRAINT "AiAnalysisRun_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RegulatoryApplicability" ADD CONSTRAINT "RegulatoryApplicability_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

