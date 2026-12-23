from app.services.appointment_service import appointment_service

def history(appointment_id): return [item for item in appointment_service.history if item.appointment.id == appointment_id]
