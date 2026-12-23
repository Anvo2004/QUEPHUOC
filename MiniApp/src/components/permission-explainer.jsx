import React, { useCallback, useRef, useState } from "react";
import { getSetting } from "zmp-sdk/apis";
import { QpButton, QpTile } from "./qp/qp.jsx";

// ============================================================
// Giải thích ngữ cảnh TRƯỚC khi hiện hộp xin quyền của Zalo — theo chính sách kiểm
// duyệt Zalo Mini App (mục 6.1 "Ngữ cảnh xin quyền", go.zalo.me/cskiemduyetZMA):
//   - KHÔNG xin quyền ngay khi mở trang; chỉ xin khi người dùng chủ động bấm nút
//     liên quan (Gửi phản ánh, Lấy vị trí, Liên kết...).
//   - Trước hộp xin quyền phải có màn giải thích rõ VÌ SAO cần thông tin đó.
// Cách dùng:
//   const { explain, sheet } = usePermissionExplainer();
//   if (await explain({ scope: "scope.userInfo", title, reason, items })) { ...gọi API Zalo... }
//   return <>{...}{sheet}</>;
// explain() trả true khi người dùng bấm "Đồng ý" (hoặc quyền đã được cấp từ trước —
// khi đó không hiện gì), false khi bấm "Để sau".
// ============================================================

export async function hasScope(scope) {
  try {
    const { authSetting } = await getSetting({});
    return Boolean(authSetting && authSetting[scope]);
  } catch {
    return false; // ngoài Zalo / API lỗi → coi như chưa cấp, vẫn giải thích trước
  }
}

export function usePermissionExplainer() {
  const [req, setReq] = useState(null);
  const resolver = useRef(null);

  const explain = useCallback(async (opts) => {
    if (opts.scope && (await hasScope(opts.scope))) return true;
    return new Promise((resolve) => {
      resolver.current = resolve;
      setReq(opts);
    });
  }, []);

  const close = (ok) => {
    setReq(null);
    const r = resolver.current;
    resolver.current = null;
    if (r) r(ok);
  };

  const sheet = req ? (
    <div className="qp-consent" role="dialog" aria-modal="true" aria-labelledby="qp-consent-title">
      <button type="button" className="qp-consent__backdrop" aria-label="Đóng" onClick={() => close(false)} />
      <div className="qp-consent__card">
        <span className="qp-consent__grab" aria-hidden="true" />
        <h3 id="qp-consent-title" className="qp-consent__title">{req.title}</h3>
        {req.reason && <p className="qp-consent__reason">{req.reason}</p>}
        {(req.items || []).map((it) => (
          <div className="qp-perm" key={it.label}>
            <QpTile icon={it.icon || "user"} tone={it.tone || "green"} size={40} />
            <span>
              <b>{it.label}</b>
              {it.desc && <small>{it.desc}</small>}
            </span>
          </div>
        ))}
        <p className="qp-consent__note">
          {req.note || "Sau khi bạn bấm Đồng ý, Zalo sẽ hỏi bạn xác nhận cho phép. Bạn có thể từ chối và vẫn tiếp tục sử dụng."}
        </p>
        <div className="qp-consent__actions">
          <QpButton variant="ghost" onClick={() => close(false)}>
            {req.cancelText || "Để sau"}
          </QpButton>
          <QpButton onClick={() => close(true)}>{req.okText || "Đồng ý"}</QpButton>
        </div>
      </div>
    </div>
  ) : null;

  return { explain, sheet };
}
