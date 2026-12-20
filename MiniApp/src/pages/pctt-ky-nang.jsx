import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Page, Box } from "zmp-ui";
import { QpHero, QpBody } from "../components/qp/qp.jsx";
import HeroIcon from "../components/ns/hero-icon.jsx";
import API_BASE_URL from "../data/api-config.js";

const PcttKyNangPage = () => {
  const navigate = useNavigate();
  const [skills, setSkills] = useState([]);

  useEffect(() => {
    fetch(`${API_BASE_URL}/api/public/pctt-skills`)
      .then((res) => res.json())
      .then((data) => setSkills(data.items || []))
      .catch(() => setSkills([]));
  }, []);

  return (
    <Page className="qp-page page-lookup">
      <QpHero png="learn" title="Kỹ năng PCTT" desc="Infographic và video hướng dẫn kỹ năng phòng chống thiên tai theo từng loại hình" />
      <QpBody>

      <Box className="section">
        <div className="quick-links">
          {skills.map((skill) => (
            <button
              key={skill.id}
              type="button"
              className="quick-links__item"
              onClick={() => navigate(`/pctt-ky-nang/${skill.id}`)}
            >
              <span className="quick-links__icon"><HeroIcon e={skill.icon} /></span>
              <span className="quick-links__label">{skill.label}</span>
            </button>
          ))}
        </div>
      </Box>
      </QpBody>
    </Page>
  );
};

export default PcttKyNangPage;
