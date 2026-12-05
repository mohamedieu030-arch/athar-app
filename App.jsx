import React, { useEffect, useState } from 'react';

const STORAGE_KEY = 'athar_archive_items_v1';

const DEFAULT_ITEMS = [
  {
    id: 'welcome-1',
    type: 'رسالة',
    title: 'بداية الأرشيف',
    body: 'لحظة هادئة لحفظ الرسائل والذكريات التي تستحق البقاء.',
    date: 'اليوم',
  },
];

export default function App() {
  const [view, setView] = useState('home'); // 'home' | 'idea' | 'archive'
  const [items, setItems] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (_) {}
    return DEFAULT_ITEMS;
  });
  const [type, setType] = useState('رسالة');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch (_) {}
  }, [items]);

  function handleAddItem(e) {
    e.preventDefault();
    if (!title.trim() && !body.trim()) return;
    const newItem = {
      id: String(Date.now()),
      type,
      title: title.trim() || 'ذكرى بدون عنوان',
      body: body.trim(),
      date: new Date().toLocaleDateString('ar-EG'),
    };
    setItems((prev) => [newItem, ...prev]);
    setTitle('');
    setBody('');
  }

  function handleDelete(id) {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }

  return (
    <div
      dir="rtl"
      style={{
        minHeight: '100dvh',
        overflowY: 'auto',
        background: '#f8fafc',
        color: '#0f172a',
        fontFamily: 'system-ui, -apple-system, sans-serif',
        padding: '24px 16px 48px',
        boxSizing: 'border-box',
      }}
    >
      <div style={{ maxWidth: '680px', margin: '0 auto' }}>
        <header
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            marginBottom: '24px',
            flexWrap: 'wrap',
          }}
        >
          <div>
            <span
              style={{
                display: 'inline-block',
                fontSize: '12px',
                background: '#e0e7ff',
                color: '#1d4ed8',
                padding: '4px 10px',
                borderRadius: '999px',
                marginBottom: '6px',
              }}
            >
              إصدار تجريبي 0.1.0
            </span>
            <h1 style={{ margin: 0, fontSize: '28px' }}>أثر — أرشيف الذكريات</h1>
          </div>

          {view !== 'home' && (
            <button
              type="button"
              onClick={() => setView('home')}
              style={{
                padding: '10px 14px',
                borderRadius: '10px',
                border: '1px solid #cbd5e1',
                background: '#ffffff',
                color: '#0f172a',
                cursor: 'pointer',
                fontWeight: 600,
              }}
            >
              الرئيسية
            </button>
          )}
        </header>

        {view === 'home' && (
          <section
            style={{
              background: '#ffffff',
              borderRadius: '18px',
              padding: '28px 22px',
              boxShadow: '0 8px 24px rgba(15, 23, 42, 0.06)',
              border: '1px solid #e2e8f0',
            }}
          >
            <h2 style={{ marginTop: 0, fontSize: '22px' }}>
              احفظ اللحظات التي تستحق البقاء
            </h2>
            <p style={{ lineHeight: 1.8, color: '#475569', marginBottom: '24px' }}>
              أرشيف شخصي هادئ لرسائلك وذكرياتك واللحظات التي عشتها، في مكان مصمم ليبقى محفوظًا ويعود إليك حين تحتاجه.
            </p>

            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => setView('archive')}
                style={{
                  padding: '12px 20px',
                  borderRadius: '12px',
                  border: 'none',
                  background: '#2563eb',
                  color: '#ffffff',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                ادخل إلى الأرشيف
              </button>

              <button
                type="button"
                onClick={() => setView('idea')}
                style={{
                  padding: '12px 20px',
                  borderRadius: '12px',
                  border: '1px solid #cbd5e1',
                  background: '#f8fafc',
                  color: '#0f172a',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                تعرّف على الفكرة
              </button>
            </div>

            <p style={{ marginTop: '20px', marginBottom: 0, fontSize: '13px', color: '#64748b' }}>
              البيانات تُحفظ محلياً في متصفحك • بدون حسابات معقدة
            </p>
          </section>
        )}

        {view === 'idea' && (
          <section
            style={{
              background: '#ffffff',
              borderRadius: '18px',
              padding: '24px',
              border: '1px solid #e2e8f0',
            }}
          >
            <h2 style={{ marginTop: 0 }}>فكرة الأرشيف</h2>
            <p style={{ lineHeight: 1.8, color: '#475569' }}>
              تطبيق بسيط يجمع ما تكتب أو تحفظ من أثر يومي في مكان منظم بعيداً عن الضوضاء.
            </p>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
                gap: '12px',
                margin: '20px 0',
              }}
            >
              <div style={{ background: '#f8fafc', padding: '14px', borderRadius: '12px' }}>
                <strong>رسائل</strong>
                <p style={{ margin: '6px 0 0', fontSize: '14px', color: '#475569' }}>
                  كلمات وخواطر محفوظة لوقتها.
                </p>
              </div>
              <div style={{ background: '#f8fafc', padding: '14px', borderRadius: '12px' }}>
                <strong>ذكريات</strong>
                <p style={{ margin: '6px 0 0', fontSize: '14px', color: '#475569' }}>
                  مواقف وتفاصيل لا تحب أن تنساها.
                </p>
              </div>
              <div style={{ background: '#f8fafc', padding: '14px', borderRadius: '12px' }}>
                <strong>لحظات</strong>
                <p style={{ margin: '6px 0 0', fontSize: '14px', color: '#475569' }}>
                  تسجيل سريع للحظة عابرة أو مهمة.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setView('archive')}
              style={{
                padding: '12px 20px',
                borderRadius: '12px',
                border: 'none',
                background: '#2563eb',
                color: '#ffffff',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              ادخل إلى الأرشيف
            </button>
          </section>
        )}

        {view === 'archive' && (
          <section style={{ display: 'grid', gap: '18px' }}>
            <form
              onSubmit={handleAddItem}
              style={{
                background: '#ffffff',
                borderRadius: '18px',
                padding: '20px',
                border: '1px solid #e2e8f0',
                display: 'grid',
                gap: '12px',
              }}
            >
              <h2 style={{ margin: 0, fontSize: '20px' }}>إضافة أثر جديد</h2>

              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                style={{
                  padding: '10px 12px',
                  borderRadius: '10px',
                  border: '1px solid #cbd5e1',
                  background: '#ffffff',
                  fontSize: '15px',
                }}
              >
                <option value="رسالة">رسالة</option>
                <option value="ذكرى">ذكرى</option>
                <option value="لحظة">لحظة</option>
              </select>

              <input
                type="text"
                placeholder="عنوان الذكرى أو الرسالة"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                style={{
                  padding: '10px 12px',
                  borderRadius: '10px',
                  border: '1px solid #cbd5e1',
                  fontSize: '15px',
                }}
              />

              <textarea
                rows={4}
                placeholder="اكتب التفاصيل هنا..."
                value={body}
                onChange={(e) => setBody(e.target.value)}
                style={{
                  padding: '10px 12px',
                  borderRadius: '10px',
                  border: '1px solid #cbd5e1',
                  fontSize: '15px',
                  resize: 'vertical',
                }}
              />

              <button
                type="submit"
                style={{
                  padding: '12px 18px',
                  borderRadius: '12px',
                  border: 'none',
                  background: '#2563eb',
                  color: '#ffffff',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                حفظ في الأرشيف
              </button>
            </form>

            <div style={{ display: 'grid', gap: '12px' }}>
              {items.map((item) => (
                <article
                  key={item.id}
                  style={{
                    background: '#ffffff',
                    borderRadius: '16px',
                    padding: '18px',
                    border: '1px solid #e2e8f0',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '8px',
                      marginBottom: '8px',
                    }}
                  >
                    <span
                      style={{
                        fontSize: '12px',
                        background: '#eff6ff',
                        color: '#1d4ed8',
                        padding: '3px 10px',
                        borderRadius: '999px',
                        fontWeight: 600,
                      }}
                    >
                      {item.type} • {item.date}
                    </span>

                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      style={{
                        border: 'none',
                        background: 'transparent',
                        color: '#dc2626',
                        cursor: 'pointer',
                        fontSize: '13px',
                        fontWeight: 600,
                      }}
                    >
                      حذف
                    </button>
                  </div>

                  <h3 style={{ margin: '0 0 6px', fontSize: '18px' }}>{item.title}</h3>
                  {item.body && (
                    <p style={{ margin: 0, color: '#475569', lineHeight: 1.7, whiteSpace: 'pre-wrap' }}>
                      {item.body}
                    </p>
                  )}
                </article>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
