class SMSService:
    def send(self,recipient:str,message:str,template:str|None=None)->dict:
        return {'accepted': True, 'provider': 'mock', 'recipient': recipient}
sms_service=SMSService()
