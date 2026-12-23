import { apiClient } from './client'
import type { LanguageCode } from '@/components/providers/language-provider'

export async function translateRuntime(text: string, sourceLanguage: LanguageCode, targetLanguage: LanguageCode) {
  if (sourceLanguage === targetLanguage) return text
  const response = await apiClient.post<{ text: string }>('/translation', {
    text,
    source_language: sourceLanguage,
    target_language: targetLanguage,
  })
  return response.text
}
