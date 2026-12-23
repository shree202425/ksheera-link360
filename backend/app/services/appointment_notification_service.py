class AppointmentNotificationService:
    def notify(self,event:str,appointment_id:str,recipient_id:str):
        return {'event':event,'appointment_id':appointment_id,'recipient_id':recipient_id,'queued':False}
appointment_notification_service=AppointmentNotificationService()
