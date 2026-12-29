/* ══════════════════════════════════════════════════════
   가연님 대시보드 — state/uiState.js
   화면이 들고 있는 UI 상태 (보고 있는 달·고른 날짜·열린 모달)
   (app.js 에서 기능별로 분리 · 동작은 그대로)
   ══════════════════════════════════════════════════════ */

/* 화면이 들고 있는 UI 상태 — 액션·홈·모달이 함께 읽고 쓴다.
   (원래 app.js 한 파일의 최상단 let 변수들이었고, 모듈로 나뉘면서 한 곳에 모았다) */
import { todayISO } from '../lib/helpers.js?v=61';

const firstOfMonth = () => { const d = new Date(); d.setDate(1); return d; };

export const ui = {
  viewMonth: firstOfMonth(),      /* 홈 캘린더가 보여 주는 달 */
  finMonth: firstOfMonth(),       /* 가계부가 보여 주는 달 */
  finSel: todayISO(),             /* 가계부에서 고른 날짜 */
  studyMonth: firstOfMonth(),     /* STUDY 캘린더가 보여 주는 달 */
  studySel: todayISO(),           /* STUDY 캘린더에서 고른 날짜 */
  calxMonth: firstOfMonth(),      /* 큰 캘린더가 보여 주는 달 */
  calxSel: null,                  /* 큰 캘린더에서 고른 날짜 */
  calxCats: [],                   /* 큰 캘린더 분류 필터 — 비어 있으면 전부 보기 */
  calxReturn: false,              /* 날짜 상세를 닫으면 큰 캘린더로 돌아가기 */
  finDetailReturn: false,         /* 가계부 상세를 닫으면 가계부로 돌아가기 */
  goalArchOpen: false,            /* 투자 탭 '종료된 목표 보기' 펼침 여부 (기본은 접힘) */
  openModalType: null,            /* 열려 있는 모달 종류 */
  openModalArg: null,             /* 열린 모달에 넘긴 인자 */
};
