alter table public.questions drop constraint questions_question_type_check;
alter table public.questions add constraint questions_question_type_check
  check (question_type in ('SINGLE_CHOICE','IMAGE_CHOICE','MULTI_FILL_BLANK','TRUE_FALSE','SPOT_DIFFERENCE','ACTION_BUILDER','IMAGE_MATCH'));

-- Match answers are the right-hand option keys in left-hand image order.
-- The existing grader checks option membership, uniqueness and exact order.
update public.questions
set question_type = 'IMAGE_MATCH',
    prompt_text = 'Nối mỗi biểu tượng với hình mô tả phù hợp.',
    options_json = '[
  {
    "key": "match-1",
    "text": "Quản lí dự báo · Tự chủ · Đồng lực",
    "imageUrl": "/assets/vision2035/match-03/label-1.png"
  },
  {
    "key": "match-2",
    "text": "Số hóa quy trình · Vận hành dữ liệu · Tài năng số",
    "imageUrl": "/assets/vision2035/match-03/label-2.png"
  },
  {
    "key": "match-3",
    "text": "Phát triển bền vững · Chiến lược nhà máy · Thông minh lai",
    "imageUrl": "/assets/vision2035/match-03/label-3.png"
  },
  {
    "key": "match-4",
    "text": "Nuôi dưỡng · Tự hào · Sáng tạo",
    "imageUrl": "/assets/vision2035/match-03/label-4.png"
  }
]'::jsonb,
    correct_answer_json = '{"keys":["match-2","match-4","match-1","match-3"]}'::jsonb,
    explanation = 'Đáp án được xếp theo thứ tự biểu tượng DX, FX, GX và BX.',
    media_urls_json = '["/assets/vision2035/match-03/item-1.png","/assets/vision2035/match-03/item-2.png","/assets/vision2035/match-03/item-3.png","/assets/vision2035/match-03/item-4.png"]'::jsonb,
    shuffle_options = false
where question_code = 'V2035-03';
