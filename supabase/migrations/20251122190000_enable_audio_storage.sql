-- Enable public bucket for storing complaint audio files
INSERT INTO storage.buckets (id, name, public)
VALUES ('complaint-audio', 'complaint-audio', true)
ON CONFLICT (id) DO NOTHING;
