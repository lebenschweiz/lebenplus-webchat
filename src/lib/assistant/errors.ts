import type { AssistantError } from "./messages";

export const assistantErrors: Record<AssistantError, string> = {
  login: "Bitte melde dich erneut an.",
  premium: "Der KI-Assistent ist für Premium-Mitglieder verfügbar.",
  unavailable: "Der KI-Assistent ist noch nicht aktiviert.",
  invalid: "Bitte formuliere eine kurze Frage und versuche es erneut.",
  rate: "Du hast gerade zu viele Fragen gestellt. Warte kurz oder versuche es später erneut.",
  budget: "Das monatliche KI-Budget ist ausgeschöpft. Im nächsten Monat geht es weiter.",
  provider: "Der KI-Assistent ist gerade nicht erreichbar. Bitte versuche es später erneut.",
  provider_quota: "Das OpenAI-API-Kontingent ist aufgebraucht oder noch nicht freigeschaltet. Das LebenPlus-Team prüft den Zugang.",
  provider_model: "Das KI-Modell ist für dieses OpenAI-Projekt aktuell nicht verfügbar.",
  provider_auth: "Der Zugang zum KI-Dienst muss vom LebenPlus-Team überprüft werden.",
  provider_rate: "Der KI-Dienst ist gerade ausgelastet. Bitte versuche es später erneut.",
  provider_request: "Die KI-Anfrage wurde vom Anbieter abgelehnt. Das LebenPlus-Team prüft die Verbindung.",
  provider_empty: "Die KI hat keine vollständige Antwort erzeugt. Versuche eine kürzere Frage.",
};
