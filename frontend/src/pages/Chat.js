import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { Search, Plus, Send, Paperclip, Trash2, Download, Home } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Slider } from '@/components/ui/slider';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useNavigate } from 'react-router-dom';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function Chat() {
  const navigate = useNavigate();
  const [conversations, setConversations] = useState([]);
  const [activeConversation, setActiveConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Settings
  const [memoryEnabled, setMemoryEnabled] = useState(true);
  const [temperature, setTemperature] = useState(0.7);
  const [maxTokens, setMaxTokens] = useState(2000);
  const [selectedModel, setSelectedModel] = useState('gpt-4o-mini');
  const [selectedProvider, setSelectedProvider] = useState('openai');
  
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    loadConversations();
  }, []);

  const loadConversations = async () => {
    try {
      const response = await axios.get(`${API}/conversations`);
      setConversations(response.data);
      
      // Auto-select first conversation if none selected
      if (!activeConversation && response.data.length > 0) {
        loadConversation(response.data[0].id);
      }
    } catch (error) {
      console.error('Failed to load conversations:', error);
      toast.error('Failed to load conversations');
    }
  };

  const loadConversation = async (conversationId) => {
    try {
      const response = await axios.get(`${API}/conversations/${conversationId}`);
      setActiveConversation(response.data.conversation);
      setMessages(response.data.messages.filter(msg => msg.role !== 'system'));
      
      // Load settings from conversation
      const conv = response.data.conversation;
      setMemoryEnabled(conv.memory_enabled);
      setTemperature(conv.temperature);
      setMaxTokens(conv.max_tokens);
      setSelectedModel(conv.model);
      setSelectedProvider(conv.provider);
    } catch (error) {
      console.error('Failed to load conversation:', error);
      toast.error('Failed to load conversation');
    }
  };

  const createNewConversation = async () => {
    try {
      const response = await axios.post(`${API}/conversations`, {
        title: `New Chat ${new Date().toLocaleDateString()}`
      });
      
      await loadConversations();
      loadConversation(response.data.id);
      toast.success('New conversation created');
    } catch (error) {
      console.error('Failed to create conversation:', error);
      toast.error('Failed to create conversation');
    }
  };

  const deleteConversation = async (conversationId, e) => {
    e.stopPropagation();
    
    if (!window.confirm('Delete this conversation?')) return;
    
    try {
      await axios.delete(`${API}/conversations/${conversationId}`);
      
      if (activeConversation?.id === conversationId) {
        setActiveConversation(null);
        setMessages([]);
      }
      
      await loadConversations();
      toast.success('Conversation deleted');
    } catch (error) {
      console.error('Failed to delete conversation:', error);
      toast.error('Failed to delete conversation');
    }
  };

  const sendMessage = async () => {
    if (!inputMessage.trim() || !activeConversation) return;
    
    const userMessage = {
      role: 'user',
      content: inputMessage,
      timestamp: new Date().toISOString()
    };
    
    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');
    setIsLoading(true);

    try {
      const response = await axios.post(`${API}/chat`, {
        conversation_id: activeConversation.id,
        message: inputMessage,
        memory_enabled: memoryEnabled,
        temperature: temperature,
        max_tokens: maxTokens,
        model: selectedModel,
        provider: selectedProvider
      });

      setMessages(prev => [...prev, response.data.message]);
      setActiveConversation(response.data.conversation);
    } catch (error) {
      console.error('Failed to send message:', error);
      toast.error('Failed to send message');
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file || !activeConversation) return;

    const formData = new FormData();
    formData.append('file', file);
    formData.append('conversation_id', activeConversation.id);

    try {
      const response = await axios.post(`${API}/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      toast.success(`File uploaded: ${response.data.filename}`);
      loadConversation(activeConversation.id);
    } catch (error) {
      console.error('Failed to upload file:', error);
      toast.error('Failed to upload file');
    }
  };

  const exportConversation = async (format = 'json') => {
    if (!activeConversation) return;

    try {
      const response = await axios.get(
        `${API}/conversations/${activeConversation.id}/export?format=${format}`
      );
      
      const dataStr = format === 'json' 
        ? JSON.stringify(response.data, null, 2)
        : response.data.content;
      
      const dataBlob = new Blob([dataStr], { type: 'text/plain' });
      const url = URL.createObjectURL(dataBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `cognito-chat-${activeConversation.id}.${format}`;
      link.click();
      
      toast.success('Conversation exported');
    } catch (error) {
      console.error('Failed to export conversation:', error);
      toast.error('Failed to export conversation');
    }
  };

  const useQuickPrompt = (prompt) => {
    setInputMessage(prompt);
  };

  const filteredConversations = conversations.filter(conv =>
    conv.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const modelOptions = {
    openai: [
      { value: 'gpt-4o-mini', label: 'GPT-4o Mini' },
      { value: 'gpt-4o', label: 'GPT-4o' },
      { value: 'gpt-5', label: 'GPT-5' }
    ],
    anthropic: [
      { value: 'claude-sonnet-4-20250514', label: 'Claude Sonnet 4' },
      { value: 'claude-3-7-sonnet-20250219', label: 'Claude 3.7 Sonnet' }
    ],
    gemini: [
      { value: 'gemini-2.0-flash', label: 'Gemini 2.0 Flash' },
      { value: 'gemini-1.5-pro', label: 'Gemini 1.5 Pro' }
    ]
  };

  return (
    <div className="chat-container" data-testid="chat-page">
      {/* Left Sidebar */}
      <div className="chat-sidebar" data-testid="chat-sidebar">
        <div className="sidebar-header">
          <div className="logo" style={{ cursor: 'pointer' }} onClick={() => navigate('/')} data-testid="logo-home-button">
            <Home size={20} style={{ display: 'inline', marginRight: '8px' }} />
            Cognito
          </div>
          
          <Button
            onClick={createNewConversation}
            className="w-full"
            style={{ background: 'linear-gradient(135deg, #0ea5e9 0%, #0284c7 100%)', border: 'none' }}
            data-testid="new-conversation-button"
          >
            <Plus size={18} style={{ marginRight: '8px' }} />
            New Conversation
          </Button>
          
          <div style={{ position: 'relative', marginTop: '1rem' }}>
            <Search 
              size={18} 
              style={{ 
                position: 'absolute', 
                left: '12px', 
                top: '50%', 
                transform: 'translateY(-50%)',
                color: '#64748b'
              }} 
            />
            <Input
              placeholder="Search conversations..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ paddingLeft: '40px' }}
              data-testid="conversation-search-input"
            />
          </div>
        </div>
        
        <div className="conversation-list" data-testid="conversation-list">
          {filteredConversations.map((conv) => (
            <div
              key={conv.id}
              className={`conversation-item ${activeConversation?.id === conv.id ? 'active' : ''}`}
              onClick={() => loadConversation(conv.id)}
              data-testid={`conversation-item-${conv.id}`}
            >
              <span className="conversation-title">{conv.title}</span>
              <Trash2 
                size={16} 
                onClick={(e) => deleteConversation(conv.id, e)}
                style={{ cursor: 'pointer', color: '#ef4444', flexShrink: 0 }}
                data-testid={`delete-conversation-${conv.id}`}
              />
            </div>
          ))}
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="chat-main" data-testid="chat-main">
        <div className="chat-header">
          <h2 className="chat-title" data-testid="chat-header-title">
            {activeConversation?.title || 'Select a conversation'}
          </h2>
        </div>
        
        <div className="chat-messages" data-testid="chat-messages-container">
          {messages.length === 0 && !isLoading && (
            <div style={{ 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center', 
              height: '100%',
              color: '#64748b',
              fontSize: '1.1rem'
            }}>
              Start a conversation with Cognito
            </div>
          )}
          
          {messages.map((msg, index) => (
            <div 
              key={index} 
              className={`message ${msg.role}`}
              data-testid={`message-${msg.role}-${index}`}
            >
              <div className="message-avatar">
                {msg.role === 'user' ? '👤' : '🤖'}
              </div>
              <div className="message-content">
                <div className="message-bubble">{msg.content}</div>
                <div className="message-timestamp">
                  {new Date(msg.timestamp).toLocaleTimeString()}
                </div>
              </div>
            </div>
          ))}
          
          {isLoading && (
            <div className="message assistant" data-testid="typing-indicator">
              <div className="message-avatar">🤖</div>
              <div className="message-content">
                <div className="message-bubble">
                  <div className="typing-indicator">
                    <span className="typing-dot"></span>
                    <span className="typing-dot"></span>
                    <span className="typing-dot"></span>
                  </div>
                </div>
              </div>
            </div>
          )}
          
          <div ref={messagesEndRef} />
        </div>
        
        <div className="chat-input-container">
          <div className="quick-prompts" data-testid="quick-prompts">
            <span 
              className="quick-prompt-chip" 
              onClick={() => useQuickPrompt('Summarize the key points')}
              data-testid="quick-prompt-summarize"
            >
              Summarize
            </span>
            <span 
              className="quick-prompt-chip" 
              onClick={() => useQuickPrompt('Translate this to Hindi')}
              data-testid="quick-prompt-translate"
            >
              Translate to Hindi
            </span>
            <span 
              className="quick-prompt-chip" 
              onClick={() => useQuickPrompt('Explain in simple terms')}
              data-testid="quick-prompt-explain"
            >
              Explain Simply
            </span>
          </div>
          
          <div className="input-wrapper">
            <input
              type="text"
              className="chat-input"
              placeholder="Type your message..."
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyPress={handleKeyPress}
              disabled={!activeConversation}
              data-testid="chat-input-field"
            />
            
            <div className="input-actions">
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileUpload}
                accept=".txt,.pdf,.docx"
                style={{ display: 'none' }}
                data-testid="file-input-hidden"
              />
              <button
                className="icon-button"
                onClick={() => fileInputRef.current?.click()}
                disabled={!activeConversation}
                data-testid="attach-file-button"
              >
                <Paperclip size={20} />
              </button>
              
              <button
                className="icon-button send"
                onClick={sendMessage}
                disabled={!activeConversation || !inputMessage.trim() || isLoading}
                data-testid="send-message-button"
              >
                <Send size={20} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Right Settings Panel */}
      <div className="settings-panel" data-testid="settings-panel">
        <h3 className="panel-title">Settings</h3>
        
        <div className="setting-item">
          <Label className="setting-label">
            <span>Memory</span>
            <Switch 
              checked={memoryEnabled} 
              onCheckedChange={setMemoryEnabled}
              data-testid="memory-toggle"
            />
          </Label>
          <p style={{ fontSize: '0.8rem', color: '#64748b', marginTop: '0.5rem' }}>
            Remember conversation context
          </p>
        </div>
        
        <div className="setting-item">
          <Label className="setting-label">
            <span>Temperature</span>
            <span className="setting-value">{temperature.toFixed(1)}</span>
          </Label>
          <Slider
            value={[temperature]}
            onValueChange={(val) => setTemperature(val[0])}
            min={0}
            max={1}
            step={0.1}
            data-testid="temperature-slider"
          />
          <p style={{ fontSize: '0.8rem', color: '#64748b', marginTop: '0.5rem' }}>
            Higher = more creative
          </p>
        </div>
        
        <div className="setting-item">
          <Label className="setting-label">
            <span>Max Tokens</span>
            <span className="setting-value">{maxTokens}</span>
          </Label>
          <Slider
            value={[maxTokens]}
            onValueChange={(val) => setMaxTokens(val[0])}
            min={100}
            max={4000}
            step={100}
            data-testid="max-tokens-slider"
          />
          <p style={{ fontSize: '0.8rem', color: '#64748b', marginTop: '0.5rem' }}>
            Response length limit
          </p>
        </div>
        
        <div className="setting-item">
          <Label className="setting-label">Provider</Label>
          <Select value={selectedProvider} onValueChange={setSelectedProvider}>
            <SelectTrigger data-testid="provider-select-trigger">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="openai" data-testid="provider-option-openai">OpenAI</SelectItem>
              <SelectItem value="anthropic" data-testid="provider-option-anthropic">Anthropic</SelectItem>
              <SelectItem value="gemini" data-testid="provider-option-gemini">Gemini</SelectItem>
            </SelectContent>
          </Select>
        </div>
        
        <div className="setting-item">
          <Label className="setting-label">Model</Label>
          <Select value={selectedModel} onValueChange={setSelectedModel}>
            <SelectTrigger data-testid="model-select-trigger">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {modelOptions[selectedProvider]?.map(model => (
                <SelectItem 
                  key={model.value} 
                  value={model.value}
                  data-testid={`model-option-${model.value}`}
                >
                  {model.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        
        <div className="setting-item">
          <Button
            onClick={() => exportConversation('json')}
            className="w-full"
            variant="outline"
            disabled={!activeConversation}
            data-testid="export-json-button"
          >
            <Download size={16} style={{ marginRight: '8px' }} />
            Export as JSON
          </Button>
        </div>
        
        <div className="setting-item">
          <Button
            onClick={() => exportConversation('txt')}
            className="w-full"
            variant="outline"
            disabled={!activeConversation}
            data-testid="export-txt-button"
          >
            <Download size={16} style={{ marginRight: '8px' }} />
            Export as TXT
          </Button>
        </div>
      </div>
    </div>
  );
}