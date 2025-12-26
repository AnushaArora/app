import { useState, useEffect } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { api } from '../lib/api';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import {
  BookOpen, ArrowLeft, Brain, GitBranch, AlignLeft, Loader2,
  Play, Pause, Clock, Download, Settings
} from 'lucide-react';
import { toast } from 'sonner';

// Bionic Text Component
const BionicView = ({ content }) => {
  if (!content?.bionic_text) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        Bionic text not available for this content.
      </div>
    );
  }

  return (
    <div 
      className="prose prose-lg max-w-none font-body leading-relaxed"
      dangerouslySetInnerHTML={{ __html: content.bionic_text }}
      data-testid="bionic-view"
    />
  );
};

// Summary View Component
const SummaryView = ({ content }) => {
  if (!content?.summary) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        Summary not available for this content.
      </div>
    );
  }

  return (
    <div className="prose prose-lg max-w-none" data-testid="summary-view">
      <div className="bg-secondary/50 rounded-xl p-6 mb-6">
        <h3 className="text-lg font-semibold text-foreground mb-2">AI Summary</h3>
        <p className="text-muted-foreground whitespace-pre-wrap">{content.summary}</p>
      </div>
    </div>
  );
};

// Flowchart View Component
const FlowchartView = ({ content }) => {
  if (!content?.flowchart?.nodes) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        Flowchart not available for this content.
      </div>
    );
  }

  const { nodes, edges } = content.flowchart;

  return (
    <div className="min-h-[400px] bg-muted/30 rounded-xl p-8" data-testid="flowchart-view">
      <div className="flex flex-col items-center gap-6">
        {nodes.map((node, index) => (
          <div key={node.id}>
            <div className={`px-6 py-4 rounded-xl shadow-soft text-center max-w-md ${
              node.type === 'main' ? 'bg-primary text-white' :
              node.type === 'summary' ? 'bg-accent text-white' :
              'bg-white border border-border'
            }`}>
              <span className="font-medium">{node.label}</span>
            </div>
            {index < nodes.length - 1 && (
              <div className="w-0.5 h-8 bg-border mx-auto" />
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

// Original Text View
const TextView = ({ content }) => {
  if (!content?.original_text) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        Original text not available.
      </div>
    );
  }

  return (
    <div className="prose prose-lg max-w-none" data-testid="text-view">
      <p className="whitespace-pre-wrap text-foreground leading-relaxed">
        {content.original_text}
      </p>
    </div>
  );
};

export default function RemapperPage() {
  const { contentId } = useParams();
  const navigate = useNavigate();
  const [content, setContent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('bionic');
  
  // Reading session state
  const [isReading, setIsReading] = useState(false);
  const [readingTime, setReadingTime] = useState(0);
  const [sessionId, setSessionId] = useState(null);

  useEffect(() => {
    loadContent();
  }, [contentId]);

  useEffect(() => {
    let interval;
    if (isReading) {
      interval = setInterval(() => {
        setReadingTime(prev => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isReading]);

  const loadContent = async () => {
    try {
      const response = await api.getContentById(contentId);
      setContent(response.data);
      
      // Determine best tab based on available content
      if (response.data.bionic_text) setActiveTab('bionic');
      else if (response.data.summary) setActiveTab('summary');
      else if (response.data.flowchart) setActiveTab('flowchart');
      else setActiveTab('original');
    } catch (error) {
      toast.error('Content not found');
      navigate('/content');
    } finally {
      setLoading(false);
    }
  };

  const startReading = async () => {
    try {
      const response = await api.startSession({ 
        content_id: contentId,
        session_type: 'reading' 
      });
      setSessionId(response.data.session_id);
      setIsReading(true);
    } catch (error) {
      console.error('Failed to start session:', error);
      setIsReading(true);
    }
  };

  const pauseReading = async () => {
    setIsReading(false);
    if (sessionId && readingTime > 0) {
      try {
        await api.endSession({
          session_id: sessionId,
          duration_minutes: Math.ceil(readingTime / 60)
        });
        toast.success('Reading session saved!');
      } catch (error) {
        console.error('Failed to save session:', error);
      }
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-border/50">
        <div className="max-w-5xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link to="/content">
                <Button variant="ghost" size="icon" data-testid="back-btn">
                  <ArrowLeft className="w-5 h-5" />
                </Button>
              </Link>
              <div>
                <h1 className="text-xl font-bold text-foreground truncate max-w-md" data-testid="content-title">
                  {content?.title}
                </h1>
                <p className="text-sm text-muted-foreground">
                  {content?.input_type?.toUpperCase()} • {new Date(content?.created_at).toLocaleDateString()}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-muted">
                <Clock className="w-4 h-4 text-muted-foreground" />
                <span className="font-mono text-sm" data-testid="reading-time">
                  {formatTime(readingTime)}
                </span>
              </div>
              
              {!isReading ? (
                <Button onClick={startReading} className="btn-hero gap-2" data-testid="start-reading-btn">
                  <Play className="w-4 h-4" />
                  Start Reading
                </Button>
              ) : (
                <Button onClick={pauseReading} variant="outline" className="gap-2 rounded-full" data-testid="pause-reading-btn">
                  <Pause className="w-4 h-4" />
                  Pause
                </Button>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-5xl mx-auto px-4 py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Card className="elevated-card">
            <CardHeader>
              <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                <TabsList className="grid w-full max-w-md grid-cols-4">
                  <TabsTrigger value="bionic" className="gap-1" data-testid="tab-bionic">
                    <Brain className="w-4 h-4" />
                    <span className="hidden sm:inline">Bionic</span>
                  </TabsTrigger>
                  <TabsTrigger value="summary" className="gap-1" data-testid="tab-summary">
                    <AlignLeft className="w-4 h-4" />
                    <span className="hidden sm:inline">Summary</span>
                  </TabsTrigger>
                  <TabsTrigger value="flowchart" className="gap-1" data-testid="tab-flowchart">
                    <GitBranch className="w-4 h-4" />
                    <span className="hidden sm:inline">Flow</span>
                  </TabsTrigger>
                  <TabsTrigger value="original" className="gap-1" data-testid="tab-original">
                    <BookOpen className="w-4 h-4" />
                    <span className="hidden sm:inline">Original</span>
                  </TabsTrigger>
                </TabsList>
              </Tabs>
            </CardHeader>
            <CardContent className="pt-6">
              <Tabs value={activeTab}>
                <TabsContent value="bionic">
                  <BionicView content={content} />
                </TabsContent>
                <TabsContent value="summary">
                  <SummaryView content={content} />
                </TabsContent>
                <TabsContent value="flowchart">
                  <FlowchartView content={content} />
                </TabsContent>
                <TabsContent value="original">
                  <TextView content={content} />
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </motion.div>
      </main>
    </div>
  );
}
