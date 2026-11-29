update public.questions
set options_json = (
  select jsonb_agg(
    case when opt->>'key' = 'B' and opt->>'text' = 'Nhân viên Việt Nam phải tự làm mọi việc, không cần hỗ trợ từ Nhật.'
      then opt || jsonb_build_object('text', 'Nhân viên Việt Nam phải tự làm mọi việc, không cần hỗ trợ từ người Nhật.')
      else opt
    end order by ord
  )
  from jsonb_array_elements(options_json) with ordinality as x(opt, ord)
),
explanation = replace(
  replace(explanation, 'không cần hỗ trợ từ Nhật.', 'không cần hỗ trợ từ người Nhật.'),
  'người Nhật.”.', 'người Nhật.”'
)
where question_code = 'V2035-09'
  and jsonb_array_length(options_json) > 0;
