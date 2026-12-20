import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Page } from "zmp-ui";
import { QpHero, QpBody, QpLoading } from "../components/qp/qp.jsx";
import API_BASE_URL from "../data/api-config.js";

const PcttKyNangChiTietPage = () => {
  const { id } = useParams();
  const [skills, setSkills] = useState(null);

  useEffect(() => {
    fetch(`${API_BASE_URL}/api/public/pctt-skills`)
      .then((res) => res.json())
      .then((data) => setSkills(data.items || []))
      .catch(() => setSkills([]));
  }, []);

  if (skills === null) {
    return (
      <Page className="qp-page">
        <QpHero png="learn" title="Kỹ năng PCTT" />
        <QpBody>
          <QpLoading />
        </QpBody>
      </Page>
    );
  }
  const skill = skills.find((s) => s.id === id);

  if (!skill) {
    return (
      <Page className="qp-page">
        <QpHero png="learn" title="Kỹ năng PCTT" />
        <QpBody>
          <div className="warning-box">Không tìm thấy nội dung cho mục này.</div>
        </QpBody>
      </Page>
    );
  }

  return (
    <Page className="qp-page page-pctt-detail">
      <QpHero png="learn" title={skill.label} desc="Kỹ năng phòng chống thiên tai" />
      <QpBody>
      <div className="pctt-detail">
        {skill.videos.length > 0 && (
          <div className="pctt-detail__videos">
            {skill.videos.map((video) => (
              <div key={video.path} className="pctt-detail__video-item">
                <div className="pctt-detail__video-title">▶️ {video.title}</div>
                <video controls playsInline src={`${API_BASE_URL}${video.path}`} />
              </div>
            ))}
          </div>
        )}

        <div className="pctt-detail__images">
          {skill.images.map((img) => (
            <figure key={img.url} className="pctt-detail__image-item">
              <img src={img.url} alt={img.caption} loading="lazy" />
              <figcaption>{img.caption}</figcaption>
            </figure>
          ))}
        </div>
      </div>
      </QpBody>
    </Page>
  );
};

export default PcttKyNangChiTietPage;
