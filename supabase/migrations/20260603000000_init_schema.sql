-- Create Users table (extends Supabase Auth metadata or acts as a profile table)
CREATE TABLE IF NOT EXISTS public.users (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('admin', 'visa_officer', 'document_reviewer')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS on users
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow authenticated read users" ON public.users
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "Allow admins to write users" ON public.users
    FOR ALL TO authenticated USING (
        EXISTS (
            SELECT 1 FROM public.users
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

-- Create Applicants table
CREATE TABLE IF NOT EXISTS public.applicants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    passport_number TEXT NOT NULL,
    dob DATE NOT NULL,
    nationality TEXT NOT NULL,
    phone TEXT,
    email TEXT,
    address TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.applicants ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow authenticated full access to applicants" ON public.applicants
    FOR ALL TO authenticated USING (true);

-- Create Visa Cases table
CREATE TABLE IF NOT EXISTS public.visa_cases (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    applicant_id UUID NOT NULL REFERENCES public.applicants(id) ON DELETE CASCADE,
    country TEXT NOT NULL,
    visa_type TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('Documentation Pending', 'Under Review', 'Ready for Submission', 'Submitted', 'Approved', 'Rejected', 'Closed')),
    assigned_user UUID REFERENCES public.users(id) ON DELETE SET NULL,
    travel_date DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.visa_cases ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow authenticated full access to visa_cases" ON public.visa_cases
    FOR ALL TO authenticated USING (true);

-- Create Documents table
CREATE TABLE IF NOT EXISTS public.documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    case_id UUID NOT NULL REFERENCES public.visa_cases(id) ON DELETE CASCADE,
    document_type TEXT NOT NULL,
    file_url TEXT NOT NULL,
    ocr_status TEXT NOT NULL CHECK (ocr_status IN ('pending', 'processing', 'completed', 'failed')),
    review_status TEXT NOT NULL CHECK (review_status IN ('pending', 'under_review', 'approved', 'rejected')),
    uploaded_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow authenticated full access to documents" ON public.documents
    FOR ALL TO authenticated USING (true);

-- Create OCR Extractions table
CREATE TABLE IF NOT EXISTS public.ocr_extractions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id UUID NOT NULL REFERENCES public.documents(id) ON DELETE CASCADE,
    field_name TEXT NOT NULL,
    field_value TEXT,
    confidence_score DECIMAL(5,2) DEFAULT 0.00,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE(document_id, field_name)
);

ALTER TABLE public.ocr_extractions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow authenticated full access to ocr_extractions" ON public.ocr_extractions
    FOR ALL TO authenticated USING (true);

-- Create OCR Corrections table
CREATE TABLE IF NOT EXISTS public.ocr_corrections (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    extraction_id UUID NOT NULL REFERENCES public.ocr_extractions(id) ON DELETE CASCADE,
    original_value TEXT,
    corrected_value TEXT,
    corrected_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
    corrected_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.ocr_corrections ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow authenticated full access to ocr_corrections" ON public.ocr_corrections
    FOR ALL TO authenticated USING (true);

-- Create Checklist Templates table
CREATE TABLE IF NOT EXISTS public.checklist_templates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    country TEXT NOT NULL,
    visa_type TEXT NOT NULL,
    document_name TEXT NOT NULL,
    required BOOLEAN DEFAULT true NOT NULL,
    UNIQUE(country, visa_type, document_name)
);

ALTER TABLE public.checklist_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow authenticated read to templates" ON public.checklist_templates
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "Allow admin to write templates" ON public.checklist_templates
    FOR ALL TO authenticated USING (
        EXISTS (
            SELECT 1 FROM public.users
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

-- Create Checklist Items table
CREATE TABLE IF NOT EXISTS public.checklist_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    case_id UUID NOT NULL REFERENCES public.visa_cases(id) ON DELETE CASCADE,
    document_name TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('Missing', 'Uploaded', 'Under Review', 'Approved', 'Rejected')),
    verified_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
    verified_at TIMESTAMP WITH TIME ZONE
);

ALTER TABLE public.checklist_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow authenticated full access to checklist_items" ON public.checklist_items
    FOR ALL TO authenticated USING (true);

-- Create Case Notes table
CREATE TABLE IF NOT EXISTS public.case_notes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    case_id UUID NOT NULL REFERENCES public.visa_cases(id) ON DELETE CASCADE,
    note TEXT NOT NULL,
    created_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.case_notes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow authenticated full access to case_notes" ON public.case_notes
    FOR ALL TO authenticated USING (true);

-- Create Audit Logs table
CREATE TABLE IF NOT EXISTS public.audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_type TEXT NOT NULL,
    entity_id UUID NOT NULL,
    action TEXT NOT NULL,
    user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow authenticated full access to audit_logs" ON public.audit_logs
    FOR ALL TO authenticated USING (true);

-- Create Checklist Auto-population Trigger Function
CREATE OR REPLACE FUNCTION public.fn_initialize_case_checklist()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.checklist_items (case_id, document_name, status)
    SELECT NEW.id, document_name, 'Missing'
    FROM public.checklist_templates
    WHERE country = NEW.country AND visa_type = NEW.visa_type;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER tr_initialize_case_checklist
    AFTER INSERT ON public.visa_cases
    FOR EACH ROW
    EXECUTE FUNCTION public.fn_initialize_case_checklist();

-- Insert Default Checklist Templates
INSERT INTO public.checklist_templates (country, visa_type, document_name, required) VALUES
('Australia', 'Tourist', 'Passport', true),
('Australia', 'Tourist', 'Bank Statement', true),
('Australia', 'Tourist', 'ITR', true),
('Australia', 'Tourist', 'Salary Slip', true),
('Australia', 'Tourist', 'Employment Letter', true),
('Australia', 'Tourist', 'Leave Letter', false),
('Australia', 'Tourist', 'Travel Itinerary', true),
('Australia', 'Tourist', 'Hotel Booking', false),
('Australia', 'Tourist', 'Cover Letter', true),

('Canada', 'Tourist', 'Passport', true),
('Canada', 'Tourist', 'Bank Statement', true),
('Canada', 'Tourist', 'ITR', true),
('Canada', 'Tourist', 'Employment Letter', true),
('Canada', 'Tourist', 'Hotel Booking', true),
('Canada', 'Tourist', 'Travel Itinerary', true),

('UK', 'Visitor', 'Passport', true),
('UK', 'Visitor', 'Bank Statement', true),
('UK', 'Visitor', 'ITR', true),
('UK', 'Visitor', 'Salary Slip', true),
('UK', 'Visitor', 'Employment Letter', true),
('UK', 'Visitor', 'Travel Itinerary', true);
