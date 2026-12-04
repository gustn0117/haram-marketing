/* 자주 묻는 질문 — 웨딩홀 플랫폼식 목록: 위 2px 검은 선, 질문 줄을 누르면 회색 상자에 답 (스타일: app/(site)/site.css .hs-faq) */
export function FaqList({ items }: { items: { q: string; a: string }[] }) {
  return (
    <div className="hs-faq">
      {items.map((item) => (
        <details key={item.q}>
          <summary>
            <span className="hs-faq-q" aria-hidden="true">
              Q
            </span>
            {item.q}
          </summary>
          <p className="hs-faq-a">
            <b aria-hidden="true">A</b>
            <span>{item.a}</span>
          </p>
        </details>
      ))}
    </div>
  );
}
