import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { Search, Plus, Send, Paperclip, Trash2, Download, Home, Mic, MicOff, Sparkles } from 'lucide-react';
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

const QUOTES = [
  { text: "The best way to predict the future is to invent it.", author: "Alan Kay" },
  { text: "Intelligence is the ability to adapt to change.", author: "Stephen Hawking" },
  { text: "Artificial intelligence is the new electricity.", author: "Andrew Ng" },
  { text: "The question is not whether machines think but whether men do.", author: "B.F. Skinner" },
  { text: "AI is probably the most important thing humanity has ever worked on.", author: "Sundar Pichai" },
  { text: "The development of AI is as fundamental as the creation of the internet.", author: "Bill Gates" },
  { text: "Machine learning will automate jobs, but also create new opportunities.", author: "Dave Waters" },
  { text: "The real problem is not whether machines think but whether men do.", author: "Burrhus Frederic Skinner" },
  { text: "Success in creating AI would be the biggest event in human history.", author: "Stephen Hawking" },
  { text: "AI doesn't have to be evil to destroy humanity – if AI has a goal and humanity just happens to be in the way.", author: "Elon Musk" }
];

export default function Chat() {
  const navigate = useNavigate();
  const [conversations, setConversations] = useState([]);
  const [activeConversation, setActiveConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentQuote, setCurrentQuote] = useState(QUOTES[0]);
  const [isListening, setIsListening] = useState(false);
  
  // Settings
  const [memoryEnabled, setMemoryEnabled] = useState(true);
  const [temperature, setTemperature] = useState(0.7);
  const [maxTokens, setMaxTokens] = useState(2000);
  const [selectedModel, setSelectedModel] = useState('gpt-4o-mini');
  const [selectedProvider, setSelectedProvider] = useState('openai');
  
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const recognitionRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    loadConversations();
    
    // Random quote on load
    setCurrentQuote(QUOTES[Math.floor(Math.random() * QUOTES.length)]);
    
    // Change quote every 30 seconds
    const quoteInterval = setInterval(() => {
      setCurrentQuote(QUOTES[Math.floor(Math.random() * QUOTES.length)]);
    }, 30000);
    
    // Initialize Speech Recognition
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      recognitionRef.current.lang = 'en-US';
      
      recognitionRef.current.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        setInputMessage(transcript);
        toast.success('Voice captured successfully!');
      };
      
      recognitionRef.current.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
        toast.error('Voice recognition failed. Please try again.');
        setIsListening(false);
      };
      
      recognitionRef.current.onend = () => {
        setIsListening(false);
      };
    }
    
    return () => {
      clearInterval(quoteInterval);
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, []);

  const toggleVoiceInput = () => {
    if (!recognitionRef.current) {
      toast.error('Voice input not supported in your browser');
      return;
    }
    
    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      recognitionRef.current.start();
      setIsListening(true);
      toast.info('Listening... Speak now');
    }
  };

  const loadConversations = async () => {
    try {
      const response = await axios.get(`${API}/conversations`);
      setConversations(response.data);
      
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
            <span className="bg-gradient-to-r from-cyan-400 via-purple-400 to-pink-400 bg-clip-text text-transparent font-bold">
              Cognito
            </span>
          </div>
          
          <Button
            onClick={createNewConversation}
            className="w-full new-conversation-btn"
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
                color: '#8b5cf6'
              }} 
            />
            <Input
              placeholder="Search conversations..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ paddingLeft: '40px' }}
              className="search-input"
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
                style={{ cursor: 'pointer', flexShrink: 0 }}
                className="delete-icon"
                data-testid={`delete-conversation-${conv.id}`}
              />
            </div>
          ))}
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="chat-main" data-testid="chat-main">
        {/* Quote Banner */}
        <div className="quote-banner">
          <Sparkles size={18} className="quote-icon" />
          <div className="quote-content">
            <p className="quote-text">"{currentQuote.text}"</p>
            <p className="quote-author">— {currentQuote.author}</p>
          </div>
        </div>
        
        <div className="chat-header">
          <h2 className="chat-title" data-testid="chat-header-title">
            <span className="bg-gradient-to-r from-cyan-400 to-purple-400 bg-clip-text text-transparent">
              {activeConversation?.title || 'Select a conversation'}
            </span>
          </h2>
        </div>
        
        <div className="chat-messages" data-testid="chat-messages-container">
          {messages.length === 0 && !isLoading && (
            <div className="empty-state">
              <div className="empty-icon">💬</div>
              <p className="empty-text">Start a conversation with Cognito</p>
              <p className="empty-subtext">Ask anything, upload files, or use voice input</p>
            </div>
          )}
          
          {messages.map((msg, index) => (
            <div 
              key={index} 
              className={`message ${msg.role}`}
              data-testid={`message-${msg.role}-${index}`}
            >
              <div className={`message-avatar ${msg.role}`}>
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
              <div className="message-avatar assistant">🤖</div>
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
                title="Upload file"
              >
                <Paperclip size={20} />
              </button>
              
              <button
                className={`icon-button ${isListening ? 'listening' : ''}`}
                onClick={toggleVoiceInput}
                disabled={!activeConversation}
                data-testid="voice-input-button"
                title="Voice input"
              >
                {isListening ? <MicOff size={20} /> : <Mic size={20} />}
              </button>
              
              <button
                className="icon-button send"
                onClick={sendMessage}
                disabled={!activeConversation || !inputMessage.trim() || isLoading}
                data-testid="send-message-button"
                title="Send message"
              >
                <Send size={20} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Right Settings Panel */}
      <div className="settings-panel" data-testid="settings-panel">
        <h3 className="panel-title">
          <span className="bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
            Settings
          </span>
        </h3>
        
        <div className="setting-item">
          <Label className="setting-label">
            <span>Memory</span>
            <Switch 
              checked={memoryEnabled} 
              onCheckedChange={setMemoryEnabled}
              data-testid="memory-toggle"
            />
          </Label>
          <p className="setting-description">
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
            className="custom-slider"
            data-testid="temperature-slider"
          />
          <p className="setting-description">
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
            className="custom-slider"
            data-testid="max-tokens-slider"
          />
          <p className="setting-description">
            Response length limit
          </p>
        </div>
        
        <div className="setting-item">
          <Label className="setting-label">Provider</Label>
          <Select value={selectedProvider} onValueChange={setSelectedProvider}>
            <SelectTrigger data-testid="provider-select-trigger" className="custom-select">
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
            <SelectTrigger data-testid="model-select-trigger" className="custom-select">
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
            className="w-full export-btn"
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
            className="w-full export-btn"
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