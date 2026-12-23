TEMPLATES={'en':{},'hi':{},'kn':{}}
class NotificationTemplateService:
    def render(self,key:str,language:str='en',**variables):
        template=TEMPLATES.get(language,{}).get(key) or TEMPLATES['en'].get(key) or key
        return template.format(**variables) if isinstance(template,str) else template
notification_template_service=NotificationTemplateService()
