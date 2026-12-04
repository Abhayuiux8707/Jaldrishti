import React, { useState } from 'react';
import { Alert, Button, Card, Field, Icon, SectionTitle, Text } from '../../shared/components/Ui.jsx';
import { assistantSuggestions } from '../data/mockData.js';

const openingMessage = {
  role: 'assistant',
  text: 'I’m a prototype conversation. I cannot check current alerts or provide location-specific emergency instructions. For urgent situations, use verified local emergency channels.',
};

export default function CopilotPage({ onNavigate }) {
  const [messages, setMessages] = useState([openingMessage]);
  const [draft, setDraft] = useState('');
  const [notice, setNotice] = useState('');

  function getDemoReply(question) {
    const prompt = question.toLowerCase();
    if (prompt.includes('report') || prompt.includes('road')) return 'You can preview the report form here. Saving creates a local demo record only; it does not notify responders.';
    if (prompt.includes('water') || prompt.includes('flood')) return 'This prototype cannot check water levels. Do not walk or drive through floodwater, and follow current instructions from local authorities.';
    if (prompt.includes('prepare') || prompt.includes('rain')) return 'You can review the preparedness checklist in Prepare. Check verified local warnings for current conditions and instructions.';
    return 'I can show prototype guidance, but I cannot verify hazards, alerts, routes, or emergency contacts. Please check official local sources.';
  }

  function sendMessage(event, text = draft) {
    event?.preventDefault?.();
    const message = text.trim();
    if (!message) { setNotice('Enter a question first.'); return; }
    setMessages((current) => [...current, { role: 'user', text: message }, { role: 'assistant', text: getDemoReply(message) }]);
    setDraft('');
    setNotice('');
  }

  return <div className="page-content copilot-page ux4g-grid ux4g-gap-l">
    <SectionTitle eyebrow="Jaldrishti Co-Pilot" title="Ask a safety question" description="A conversational interface preview for future assistance." />
    <Alert tone="warning" icon="smart_toy"><Text scale="body-s">AI is not connected. Replies are fixed demo text and cannot assess your situation or current conditions.</Text></Alert>
    <div className="copilot-suggestions" aria-label="Suggested questions">{assistantSuggestions.map((question) => <Button key={question} variant="outline" size="m" className="ux4g-text-wrap" onClick={() => sendMessage(null, question)}>{question}</Button>)}</div>
    <Card className="conversation-card"><div className="ux4g-card-body ux4g-grid ux4g-gap-m">
      <div className="conversation-heading"><div><Text as="h2" scale="title-s" strong>Demo conversation</Text><Text scale="label-s">No AI service · no live data access</Text></div><Icon>forum</Icon></div>
      <div className="conversation-log" role="log" aria-live="polite" aria-relevant="additions">
        {messages.map((message, index) => <div className={`conversation-message ux4g-bg-neutral-soft ux4g-b-1 ux4g-border-neutral-subtle ux4g-radius-m ux4g-p-m ${message.role}`} key={`${message.role}-${index}`}>
          <Text as="span" scale="label-s" strong>{message.role === 'user' ? 'You' : 'Co-Pilot demo'}</Text><Text scale="body-s">{message.text}</Text>
        </div>)}
      </div>
      <form className="copilot-input-row" onSubmit={(event) => sendMessage(event)}>
        <Field id="copilot-message" label="Your question">
          <div className="ux4g-input-container ux4g-input-m ux4g-input-default ux4g-border-neutral-strong ux4g-w-100"><input id="copilot-message" type="text" value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Ask about preparedness or reporting" /></div>
        </Field>
        <Button type="submit" icon="send" className="copilot-send-button">Send</Button>
      </form>
      <div className="voice-entry-row"><Button variant="outline" size="m" type="button" icon="mic" onClick={() => setNotice('Microphone access and speech recognition are not connected in this prototype.')}>Use microphone</Button>{notice && <Text scale="body-xs" role="status">{notice}</Text>}</div>
    </div></Card>
    <Button variant="quiet" size="m" icon="health_and_safety" onClick={() => onNavigate('prepare')}>Open safety guidance</Button>
  </div>;
}
