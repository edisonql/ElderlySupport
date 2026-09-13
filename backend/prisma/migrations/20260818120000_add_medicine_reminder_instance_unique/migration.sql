-- Prevent duplicate reminder records for the same user, medicine, and scheduled time.
CREATE UNIQUE INDEX "medicine_records_userId_medicineId_plannedTime_key"
ON "medicine_records"("userId", "medicineId", "plannedTime");
