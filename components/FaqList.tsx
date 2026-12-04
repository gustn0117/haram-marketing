/* 자주 묻는 질문 — 예전 흰 톤 목록: 머리카락 선 사이 질문 줄 · 오른쪽 +, 누르면 아래 답 (스타일: app/(site)/site.css .hs-faq) */
export function FaqList({ items }: { items: { q: string; a: string }[] }) {
  return (
    <div className="hs-faq">
      {items.map((item) => (
        <details key={item.q}>
          <summary>{item.q}</summary>
          <p>{item.a}</p>
        </details>
      ))}
    </div>
  );
}
