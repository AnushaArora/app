import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Label } from '../components/ui/label';
import { Slider } from '../components/ui/slider';
import { Switch } from '../components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import {
  BookOpen, Settings, Brain, FileText, Clock, Volume2, Save, Loader2, LogOut, ArrowLeft
} from 'lucide-react';
import { toast } from 'sonner';

export default function SettingsPage() {
  const { user, logout } = useAuth();
  const [preferences, setPreferences] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);

  useEffect(() => {
    loadPreferences();
  }, []);

  const loadPreferences = async () => {
    try {
      const response = await api.getPreferences();
      setPreferences(response.data);
    } catch (error) {
      toast.error('Failed to load preferences');
    } finally {
      setLoading(false);
    }
  };

  const updatePreference = (key, value) => {
    setPreferences(prev => ({ ...prev, [key]: value }));
    setHasChanges(true);
  };

  const savePreferences = async () => {
    setSaving(true);
    try {
      await api.updatePreferences(preferences);
      toast.success('Preferences saved!');
      setHasChanges(false);
    } catch (error) {
      toast.error('Failed to save preferences');
    } finally {
      setSaving(false);
    }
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
          <Link to="/content" className="flex items-center gap-3 px-4 py-3 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground transition-colors">
            <FileText className="w-5 h-5" />
            My Content
          </Link>
          <Link to="/settings" className="flex items-center gap-3 px-4 py-3 rounded-lg bg-secondary text-foreground font-medium">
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
          className="max-w-3xl space-y-8"
        >
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-foreground mb-2" data-testid="settings-title">
                Settings
              </h1>
              <p className="text-muted-foreground">Customize your learning experience</p>
            </div>
            {hasChanges && (
              <Button onClick={savePreferences} disabled={saving} className="btn-hero" data-testid="save-settings-btn">
                {saving ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Save className="w-4 h-4 mr-2" />
                )}
                Save Changes
              </Button>
            )}
          </div>

          {/* Profile Section */}
          <Card className="elevated-card">
            <CardHeader>
              <CardTitle>Profile</CardTitle>
              <CardDescription>Your account information</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-full bg-primary/20 flex items-center justify-center">
                  <span className="text-2xl font-bold text-primary">
                    {user?.name?.charAt(0).toUpperCase()}
                  </span>
                </div>
                <div>
                  <p className="font-medium text-foreground text-lg">{user?.name}</p>
                  <p className="text-muted-foreground">{user?.email}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Focus Settings */}
          <Card className="elevated-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-primary" />
                Focus & Breaks
              </CardTitle>
              <CardDescription>Configure your study sessions</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label>Focus Session Length</Label>
                  <span className="text-sm font-medium text-primary" data-testid="focus-length-value">
                    {preferences?.focus_session_length} minutes
                  </span>
                </div>
                <Slider
                  value={[preferences?.focus_session_length || 25]}
                  onValueChange={([value]) => updatePreference('focus_session_length', value)}
                  min={5}
                  max={90}
                  step={5}
                  data-testid="focus-length-slider"
                />
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label>Break Length</Label>
                  <span className="text-sm font-medium text-primary" data-testid="break-length-value">
                    {preferences?.break_length} minutes
                  </span>
                </div>
                <Slider
                  value={[preferences?.break_length || 5]}
                  onValueChange={([value]) => updatePreference('break_length', value)}
                  min={1}
                  max={30}
                  step={1}
                  data-testid="break-length-slider"
                />
              </div>
            </CardContent>
          </Card>

          {/* Content Preferences */}
          <Card className="elevated-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Brain className="w-5 h-5 text-primary" />
                Content Preferences
              </CardTitle>
              <CardDescription>How you prefer to learn</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label>Preferred Output Format</Label>
                <Select 
                  value={preferences?.preferred_output || 'text'}
                  onValueChange={(value) => updatePreference('preferred_output', value)}
                >
                  <SelectTrigger data-testid="preferred-output-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="text">Bullet Points</SelectItem>
                    <SelectItem value="flowchart">Visual Flowcharts</SelectItem>
                    <SelectItem value="audio">Audio</SelectItem>
                    <SelectItem value="video">Short Videos</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Detail Level</Label>
                <Select 
                  value={preferences?.detail_level || 'medium'}
                  onValueChange={(value) => updatePreference('detail_level', value)}
                >
                  <SelectTrigger data-testid="detail-level-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Brief (Less Detail)</SelectItem>
                    <SelectItem value="medium">Balanced</SelectItem>
                    <SelectItem value="high">Comprehensive (More Detail)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Playback Settings */}
          <Card className="elevated-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Volume2 className="w-5 h-5 text-primary" />
                Playback Settings
              </CardTitle>
              <CardDescription>Audio and video speed preferences</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label>Audio Speed</Label>
                  <span className="text-sm font-medium text-primary" data-testid="audio-speed-value">
                    {preferences?.audio_speed}x
                  </span>
                </div>
                <Slider
                  value={[preferences?.audio_speed || 1]}
                  onValueChange={([value]) => updatePreference('audio_speed', value)}
                  min={0.5}
                  max={2}
                  step={0.25}
                  data-testid="audio-speed-slider"
                />
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label>Video Speed</Label>
                  <span className="text-sm font-medium text-primary" data-testid="video-speed-value">
                    {preferences?.video_speed}x
                  </span>
                </div>
                <Slider
                  value={[preferences?.video_speed || 1]}
                  onValueChange={([value]) => updatePreference('video_speed', value)}
                  min={0.5}
                  max={2}
                  step={0.25}
                  data-testid="video-speed-slider"
                />
              </div>
            </CardContent>
          </Card>

          {/* Display Settings */}
          <Card className="elevated-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="w-5 h-5 text-primary" />
                Display Settings
              </CardTitle>
              <CardDescription>Visual preferences</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label>Color Theme</Label>
                <Select 
                  value={preferences?.color_theme || 'light'}
                  onValueChange={(value) => updatePreference('color_theme', value)}
                >
                  <SelectTrigger data-testid="color-theme-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="light">Light and Clean</SelectItem>
                    <SelectItem value="dark">Dark and Calm</SelectItem>
                    <SelectItem value="soft">Soft Colors</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <Label>Show Progress Tracking</Label>
                  <p className="text-sm text-muted-foreground">Display streaks and stats</p>
                </div>
                <Switch
                  checked={preferences?.progress_visibility === 'visible'}
                  onCheckedChange={(checked) => updatePreference('progress_visibility', checked ? 'visible' : 'hidden')}
                  data-testid="progress-visibility-switch"
                />
              </div>
            </CardContent>
          </Card>

          {/* Mobile Save Button */}
          {hasChanges && (
            <div className="lg:hidden">
              <Button onClick={savePreferences} disabled={saving} className="w-full btn-hero">
                {saving ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Save className="w-4 h-4 mr-2" />
                )}
                Save Changes
              </Button>
            </div>
          )}
        </motion.div>
      </main>
    </div>
  );
}
