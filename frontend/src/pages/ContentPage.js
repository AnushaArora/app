import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Textarea } from '../components/ui/textarea';
import { Label } from '../components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import {
  BookOpen, FileText, Upload, ArrowLeft, Trash2, Loader2,
  Brain, GitBranch, AlignLeft, Settings, LogOut
} from 'lucide-react';
import { toast } from 'sonner';

export default function ContentPage() {
  const { user, logout } = useAuth();
  const [searchParams] = useSearchParams();
  const initialMode = searchParams.get('mode') || 'text';
  
  const [contents, setContents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  
  // Form state
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [outputFormat, setOutputFormat] = useState('bionic');
  const [file, setFile] = useState(null);

  useEffect(() => {
    loadContents();
  }, []);

  const loadContents = async () => {
    try {
      const response = await api.getContent();
      setContents(response.data);
    } catch (error) {
      toast.error('Failed to load content');
    } finally {
      setLoading(false);
    }
  };

  const handleTextSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || !text.trim()) {
      toast.error('Please fill in all fields');
      return;
    }
    
    setProcessing(true);
    try {
      await api.processTextContent({ title, text, output_format: outputFormat });
      toast.success('Content processed successfully!');
      setTitle('');
      setText('');
      loadContents();
    } catch (error) {
      toast.error('Failed to process content');
    } finally {
      setProcessing(false);
    }
  };

  const handlePdfSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || !file) {
      toast.error('Please provide a title and select a file');
      return;
    }
    
    setProcessing(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('title', title);
      formData.append('output_format', outputFormat);
      
      await api.processPdfContent(formData);
      toast.success('PDF processed successfully!');
      setTitle('');
      setFile(null);
      loadContents();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to process PDF');
    } finally {
      setProcessing(false);
    }
  };

  const handleDelete = async (contentId) => {
    if (!window.confirm('Are you sure you want to delete this content?')) return;
    
    try {
      await api.deleteContent(contentId);
      toast.success('Content deleted');
      loadContents();
    } catch (error) {
      toast.error('Failed to delete content');
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Sidebar */}
      <aside className="fixed left-0 top-0 bottom-0 w-64 bg-white border-r border-border/50 p-6 hidden lg:flex flex-col">
        <div className="flex items-center gap-3 mb-10">
          <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center">
            <BookOpen className="w-6 h-6 text-white" />
          </div>
          <span className="font-heading text-xl font-bold text-foreground">FocusFlow</span>
        </div>

        <nav className="space-y-2 flex-1">
          <Link to="/dashboard" className="flex items-center gap-3 px-4 py-3 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground transition-colors">
            <Brain className="w-5 h-5" />
            Dashboard
          </Link>
          <Link to="/content" className="flex items-center gap-3 px-4 py-3 rounded-lg bg-secondary text-foreground font-medium">
            <FileText className="w-5 h-5" />
            My Content
          </Link>
          <Link to="/settings" className="flex items-center gap-3 px-4 py-3 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground transition-colors">
            <Settings className="w-5 h-5" />
            Settings
          </Link>
        </nav>

        <div className="border-t border-border pt-4">
          <Button variant="ghost" className="w-full justify-start text-muted-foreground" onClick={logout}>
            <LogOut className="w-4 h-4 mr-2" />
            Log out
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="lg:ml-64 p-6 lg:p-10">
        {/* Mobile Header */}
        <div className="lg:hidden flex items-center justify-between mb-6">
          <Link to="/dashboard" className="flex items-center gap-2 text-muted-foreground">
            <ArrowLeft className="w-5 h-5" />
            Back
          </Link>
          <Button variant="ghost" size="icon" onClick={logout}>
            <LogOut className="w-5 h-5" />
          </Button>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-8"
        >
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2" data-testid="content-page-title">
              Content Library
            </h1>
            <p className="text-muted-foreground">Upload and process your study materials</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Upload Section */}
            <div className="lg:col-span-5">
              <Card className="elevated-card">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Upload className="w-5 h-5 text-primary" />
                    Add New Content
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <Tabs defaultValue={initialMode} className="w-full">
                    <TabsList className="grid w-full grid-cols-2 mb-6">
                      <TabsTrigger value="text" data-testid="tab-text">Paste Text</TabsTrigger>
                      <TabsTrigger value="pdf" data-testid="tab-pdf">Upload PDF</TabsTrigger>
                    </TabsList>

                    <TabsContent value="text">
                      <form onSubmit={handleTextSubmit} className="space-y-4">
                        <div className="space-y-2">
                          <Label htmlFor="text-title">Title</Label>
                          <Input
                            id="text-title"
                            placeholder="e.g., Chapter 1 Notes"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            data-testid="text-title-input"
                          />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="text-content">Content</Label>
                          <Textarea
                            id="text-content"
                            placeholder="Paste your text here..."
                            value={text}
                            onChange={(e) => setText(e.target.value)}
                            rows={8}
                            data-testid="text-content-input"
                          />
                        </div>

                        <div className="space-y-2">
                          <Label>Output Format</Label>
                          <Select value={outputFormat} onValueChange={setOutputFormat}>
                            <SelectTrigger data-testid="output-format-select">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="bionic">
                                <div className="flex items-center gap-2">
                                  <Brain className="w-4 h-4" />
                                  Bionic Reading
                                </div>
                              </SelectItem>
                              <SelectItem value="summary">
                                <div className="flex items-center gap-2">
                                  <AlignLeft className="w-4 h-4" />
                                  Summary
                                </div>
                              </SelectItem>
                              <SelectItem value="flowchart">
                                <div className="flex items-center gap-2">
                                  <GitBranch className="w-4 h-4" />
                                  Flowchart
                                </div>
                              </SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        <Button 
                          type="submit" 
                          className="w-full btn-hero" 
                          disabled={processing}
                          data-testid="process-text-btn"
                        >
                          {processing ? (
                            <>
                              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                              Processing...
                            </>
                          ) : (
                            'Process Content'
                          )}
                        </Button>
                      </form>
                    </TabsContent>

                    <TabsContent value="pdf">
                      <form onSubmit={handlePdfSubmit} className="space-y-4">
                        <div className="space-y-2">
                          <Label htmlFor="pdf-title">Title</Label>
                          <Input
                            id="pdf-title"
                            placeholder="e.g., Textbook Chapter"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            data-testid="pdf-title-input"
                          />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="pdf-file">PDF File</Label>
                          <Input
                            id="pdf-file"
                            type="file"
                            accept=".pdf"
                            onChange={(e) => setFile(e.target.files[0])}
                            data-testid="pdf-file-input"
                          />
                        </div>

                        <div className="space-y-2">
                          <Label>Output Format</Label>
                          <Select value={outputFormat} onValueChange={setOutputFormat}>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="bionic">
                                <div className="flex items-center gap-2">
                                  <Brain className="w-4 h-4" />
                                  Bionic Reading
                                </div>
                              </SelectItem>
                              <SelectItem value="summary">
                                <div className="flex items-center gap-2">
                                  <AlignLeft className="w-4 h-4" />
                                  Summary
                                </div>
                              </SelectItem>
                              <SelectItem value="flowchart">
                                <div className="flex items-center gap-2">
                                  <GitBranch className="w-4 h-4" />
                                  Flowchart
                                </div>
                              </SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        <Button 
                          type="submit" 
                          className="w-full btn-hero" 
                          disabled={processing}
                          data-testid="process-pdf-btn"
                        >
                          {processing ? (
                            <>
                              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                              Processing...
                            </>
                          ) : (
                            'Process PDF'
                          )}
                        </Button>
                      </form>
                    </TabsContent>
                  </Tabs>
                </CardContent>
              </Card>
            </div>

            {/* Content List */}
            <div className="lg:col-span-7">
              <Card className="elevated-card">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="w-5 h-5 text-primary" />
                    Your Content ({contents.length})
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {loading ? (
                    <div className="text-center py-12">
                      <Loader2 className="w-8 h-8 animate-spin text-primary mx-auto" />
                    </div>
                  ) : contents.length === 0 ? (
                    <div className="text-center py-12">
                      <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mx-auto mb-4">
                        <FileText className="w-8 h-8 text-muted-foreground" />
                      </div>
                      <p className="text-muted-foreground">No content yet. Add some above!</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {contents.map(content => (
                        <div 
                          key={content.content_id} 
                          className="flex items-center gap-4 p-4 rounded-lg border border-border hover:border-primary/50 transition-colors group"
                          data-testid={`content-list-item-${content.content_id}`}
                        >
                          <div className="w-12 h-12 rounded-lg bg-secondary flex items-center justify-center flex-shrink-0">
                            <FileText className="w-6 h-6 text-primary" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <h4 className="font-medium text-foreground truncate">{content.title}</h4>
                            <p className="text-sm text-muted-foreground">
                              {content.input_type.toUpperCase()} • {new Date(content.created_at).toLocaleDateString()}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <Link to={`/remapper/${content.content_id}`}>
                              <Button variant="outline" size="sm" data-testid={`view-content-${content.content_id}`}>
                                View
                              </Button>
                            </Link>
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              onClick={() => handleDelete(content.content_id)}
                              className="text-muted-foreground hover:text-destructive"
                              data-testid={`delete-content-${content.content_id}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </motion.div>
      </main>
    </div>
  );
}
