-- LOCAL DEVELOPMENT PLACEHOLDERS ONLY. Do not promote this content to production.
insert into public.private_contact (display_name, phone, email, location)
values ('YOUR_NAME', null, null, 'YOUR_PRIVATE_LOCATION')
on conflict ((true)) do nothing;

insert into public.cv_documents (content, is_current)
values ('{
  "name": "YOUR_NAME",
  "headline": "YOUR_PRIVATE_CV_HEADLINE",
  "summary": "YOUR_PRIVATE_CV_SUMMARY",
  "experience": [],
  "education": [],
  "skills": [],
  "certifications": [],
  "languages": [],
  "projects": []
}'::jsonb, true)
on conflict ((true)) where is_current do nothing;

insert into public.nfc_tags (display_name, tag_identifier, enabled)
values ('Development mock tag', 'MOCK-DEVELOPMENT-TAG', true)
on conflict (tag_identifier) do nothing;
