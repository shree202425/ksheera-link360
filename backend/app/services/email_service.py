class EmailService:
    def send(self,to:str,subject:str,html:str,text:str|None=None)->dict:
        return {'accepted': True, 'provider': 'mock', 'recipient': to, 'subject': subject}
email_service=EmailService()
