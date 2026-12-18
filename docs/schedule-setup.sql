-- 예약 스케줄 표. Supabase 대시보드 → SQL Editor 에서 한 번 실행한다.
create table if not exists schedule (
  id bigint generated always as identity primary key,
  trip_date date not null,
  start_time text,            -- 픽업 시간 HH:MM (서울 시간)
  pickup text,                -- 픽업 장소
  places text,                -- 지역·장소
  pax int,
  contact text,               -- 손님 연락처
  total_krw int,              -- 요금
  deposit_krw int,            -- 받은 계약금
  deposit_date date,          -- 계약금 받은 날
  status text not null default 'confirmed'
    check (status in ('confirmed', 'hold', 'cancelled')),
  note text,
  created_at timestamptz not null default now()
);

-- 브라우저에서 직접 못 읽게 막는다. 홈페이지 서버(/api)만 service_role 키로 읽고 쓴다.
alter table schedule enable row level security;
