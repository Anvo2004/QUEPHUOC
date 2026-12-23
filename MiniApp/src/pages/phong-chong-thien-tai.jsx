import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Page, Box } from "zmp-ui";
import { QpHero, QpBody } from "../components/qp/qp.jsx";
import HeroIcon from "../components/ns/hero-icon.jsx";
import API_BASE_URL from "../data/api-config.js";
import { openExternal, filterAllowedLinks } from "../utils/open-external.js";
import { useSite } from "../data/site-context.jsx";

const PhongChongThienTaiPage = () => {
  const { names: n } = useSite();
  const navigate = useNavigate();
  const [notice, setNotice] = useState(false);
  const [items, setItems] = useState([]);

  useEffect(() => {
    fetch(`${API_BASE_URL}/api/public/app-links?section=pctt`)
      .then((res) => res.json())
      .then((data) => setItems(data.items || []))
      .catch(() => setItems([]));
  }, []);

  const handleClick = (item) => {
    if (item.href) {
      openExternal(item.href);
    } else if (item.path) {
      navigate(item.path);
    } else {
      setNotice(true);
    }
  };

  return (
    <Page className="qp-page page-lookup">
      <QpHero png="storm" title="Phòng chống thiên tai" desc={<>Thông tin, kỹ năng và cảnh báo phòng chống thiên tai cho người dân {n.phrase}</>} />
      <QpBody>

      <Box className="section">
        <div className="quick-links">
          {filterAllowedLinks(items).map((item) => (
            <button
              key={item._id}
              type="button"
              className="quick-links__item"
              onClick={() => handleClick(item)}
            >
              <span className="quick-links__icon"><HeroIcon e={item.icon} /></span>
              <span className="quick-links__label">{item.label}</span>
            </button>
          ))}
        </div>

        {notice && (
          <div className="warning-box">
            🚧 <strong>Tính năng đang được hoàn thiện</strong>
            <div>Vui lòng quay lại sau. Trong lúc chờ, bạn có thể xem "Kỹ năng PCTT" ở trên.</div>
          </div>
        )}
      </Box>
      </QpBody>
    </Page>
  );
};

export default PhongChongThienTaiPage;
