class PushNotificationService:
    def send(self,device_token:str,title:str,body:str,data:dict|None=None,deep_link:str|None=None)->dict:
        return {'accepted': True, 'provider': 'mock', 'device_token': device_token}
push_notification_service=PushNotificationService()
