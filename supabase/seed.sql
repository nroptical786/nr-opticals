-- ==============================================================================
-- OPTICARE SEED DATA (For local development and testing)
-- ==============================================================================

-- 1. Services
INSERT INTO public.services (id, title, description, category, price, is_active, display_order)
VALUES
  ('a1111111-1111-1111-1111-111111111111', 'Computerised Eye Checkup', 'Quick, comprehensive vision testing with high-precision autorefractor and power recording.', 'Eye Care', 150.00, true, 1),
  ('a1111111-1111-1111-1111-111111111112', 'Designer Spectacle Frames', 'Curated collection of titanium, acetate, and lightweight metal frames fitted to your facial profile.', 'Eyewear', 799.00, true, 2),
  ('a1111111-1111-1111-1111-111111111113', 'Blue-Cut & Anti-Glare Lenses', 'High-index optical lenses with blue light filter and hydrophobic anti-reflective coating.', 'Lenses', 950.00, true, 3),
  ('a1111111-1111-1111-1111-111111111114', 'Progressive & Bifocal Lenses', 'Seamless vision transition for near, intermediate, and distance without visual lines.', 'Lenses', 2400.00, true, 4),
  ('a1111111-1111-1111-1111-111111111115', 'Contact Lens Fitting & Trials', 'Daily and monthly disposable soft contact lenses with personalized fitting guidance.', 'Contact Lenses', 450.00, true, 5),
  ('a1111111-1111-1111-1111-111111111116', 'Frame Repairs & Adjustments', 'Complimentary screw tightening, ultrasonic frame cleaning, and silicone nose pad replacements.', 'Support', 0.00, true, 6)
ON CONFLICT (id) DO NOTHING;

-- 2. Offers
INSERT INTO public.offers (id, title, description, valid_until, is_active, is_members_only)
VALUES
  ('b1111111-1111-1111-1111-111111111111', 'Buy One Frame, Get Lens 50% Off', 'Purchase any branded spectacle frame and receive 50% discount on premium anti-glare lenses.', '2026-12-31', true, false),
  ('b1111111-1111-1111-1111-111111111112', 'Member Exclusive: Free Anti-Glare Upgrade', 'Active OptiCare members receive a complimentary anti-glare coating upgrade on all single-vision lenses.', '2026-11-30', true, true),
  ('b1111111-1111-1111-1111-111111111113', 'Family Eye Health Screening Package', 'Bring up to 3 family members for simultaneous vision testing and prescription check for just ₹250.', '2026-12-15', true, false)
ON CONFLICT (id) DO NOTHING;

-- 3. Membership Plan
INSERT INTO public.membership_plans (id, plan_code, name, description, amount_inr, billing_interval, is_active)
VALUES
  ('c1111111-1111-1111-1111-111111111111', 'opticare_monthly_10', 'OptiCare Care Plus Membership', 'Full eye checkups every 6 months, lens power history in your portal, member-only discounts, and priority appointments.', 10.00, 'monthly', true)
ON CONFLICT (id) DO NOTHING;

-- 4. Videos
INSERT INTO public.videos (id, title, youtube_url, category, display_order, is_active)
VALUES
  ('d1111111-1111-1111-1111-111111111111', 'How to Clean and Care for Your Spectacle Lenses', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'Care Tips', 1, true),
  ('d1111111-1111-1111-1111-111111111112', 'Understanding Single Vision vs Progressive Lenses', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'Guides', 2, true),
  ('d1111111-1111-1111-1111-111111111113', 'First Time Wearing Contact Lenses? Beginners Guide', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'Tutorials', 3, true)
ON CONFLICT (id) DO NOTHING;
