-- Local synthetic medrag_db only. No row changes.
SELECT e.id, e.scheduled_at AT TIME ZONE 'Asia/Kolkata' AS ist,
       e.status, e.scheduled_at<=now() AS time_reached,
       e.notified_at IS NOT NULL AS worker_processed,
       e.recorded_at IS NOT NULL AS recorded,
       e.stock_deducted, s.remaining_stock, s.active,
       s.remaining_stock<=s.refill_threshold AS at_threshold,
       s.initial_stock + COALESCE((SELECT sum(quantity) FROM medication_refills WHERE schedule_id=s.id),0)
       - COALESCE((SELECT sum(stock_deducted) FROM medication_events WHERE schedule_id=s.id),0)
       = s.remaining_stock AS inventory_balances
FROM medication_events e JOIN medication_schedules s ON s.id=e.schedule_id
WHERE current_database()='medrag_db' AND s.id=2 AND s.profile_id=11 AND s.patient_id=2
ORDER BY e.scheduled_at LIMIT 2;
