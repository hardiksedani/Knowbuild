-- Enable required extension
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ===============================
-- Create user profiles table
-- ===============================
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  city TEXT NOT NULL DEFAULT 'Mumbai',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id)
);

-- ===============================
-- Create turfs table
-- ===============================
CREATE TABLE IF NOT EXISTS public.turfs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  address TEXT NOT NULL,
  city TEXT NOT NULL DEFAULT 'Mumbai',
  price_per_hour INTEGER NOT NULL,
  rating DECIMAL(3,2) DEFAULT 4.5,
  total_reviews INTEGER DEFAULT 0,
  amenities TEXT[] DEFAULT '{}',
  images TEXT[] NOT NULL DEFAULT '{}',
  sport_type TEXT NOT NULL DEFAULT 'football',
  available_hours_start TIME DEFAULT '06:00',
  available_hours_end TIME DEFAULT '23:00',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- ===============================
-- Create bookings table
-- ===============================
CREATE TABLE IF NOT EXISTS public.bookings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  turf_id UUID NOT NULL REFERENCES public.turfs(id) ON DELETE CASCADE,
  booking_date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  total_amount INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'completed', 'cancelled')),
  payment_status TEXT NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid', 'failed')),
  payment_method TEXT CHECK (payment_method IN ('online', 'venue')),
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  otp_verified BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(turf_id, booking_date, start_time)
);

-- ===============================
-- Create OTP verifications table
-- ===============================
CREATE TABLE IF NOT EXISTS public.otp_verifications (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  phone TEXT NOT NULL,
  otp TEXT NOT NULL,
  verified BOOLEAN DEFAULT false,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- ===============================
-- Enable RLS
-- ===============================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.turfs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.otp_verifications ENABLE ROW LEVEL SECURITY;

-- Force RLS for turfs
ALTER TABLE public.turfs FORCE ROW LEVEL SECURITY;

-- ===============================
-- RLS Policies
-- ===============================

-- Profiles
CREATE POLICY "Users can view their own profile" ON public.profiles
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own profile" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Turfs (public read access)
CREATE POLICY "Anyone can view turfs" ON public.turfs
  FOR SELECT USING (true);

-- Bookings
CREATE POLICY "Users can view their own bookings" ON public.bookings
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own bookings" ON public.bookings
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own bookings" ON public.bookings
  FOR UPDATE USING (auth.uid() = user_id);

-- OTP (restricted access)
CREATE POLICY "Insert OTP" ON public.otp_verifications
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Verify own OTP" ON public.otp_verifications
  FOR SELECT USING (
    phone = current_setting('request.jwt.claims', true)::json->>'phone'
  );

-- ===============================
-- Sample Turf Data (image names use .jpeg)
-- ===============================
INSERT INTO public.turfs 
(name, description, address, city, price_per_hour, rating, total_reviews, amenities, images, sport_type) 
VALUES
('Green Valley Football Turf', 'Premium artificial grass football field with floodlights and changing rooms', 'Green Valley Sports Complex, Andheri West', 'Mumbai', 2000, 4.8, 156, ARRAY['Floodlights', 'Changing Rooms', 'Parking', 'Water'], ARRAY['turf-1.jpeg'], 'football'),
('Elite Badminton Center', 'Professional indoor badminton courts with air conditioning', 'Elite Sports Center, Bandra East', 'Mumbai', 800, 4.6, 89, ARRAY['Air Conditioning', 'Professional Lighting', 'Equipment Rental', 'Lockers'], ARRAY['turf-2.jpeg'], 'badminton'),
('Royal Tennis Club', 'Premium clay tennis courts in a serene environment', 'Royal Club, Juhu', 'Mumbai', 1500, 4.9, 203, ARRAY['Professional Courts', 'Coaching Available', 'Equipment Rental', 'Refreshments'], ARRAY['turf-3.jpeg'], 'tennis'),
('Urban Basketball Arena', 'Modern indoor basketball court with wooden flooring', 'Urban Sports Complex, Powai', 'Mumbai', 1200, 4.7, 124, ARRAY['Wooden Flooring', 'Professional Hoops', 'Sound System', 'Seating'], ARRAY['turf-4.jpeg'], 'basketball');

-- ===============================
-- Auto-update updated_at triggers
-- ===============================
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_turfs_updated_at
  BEFORE UPDATE ON public.turfs
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_bookings_updated_at
  BEFORE UPDATE ON public.bookings
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
