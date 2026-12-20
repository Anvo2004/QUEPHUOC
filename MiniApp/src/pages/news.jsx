import React from "react";
import { Page } from "zmp-ui";
import { QpHero, QpBody, QpLoading } from "../components/qp/qp.jsx";
import NewsCard from "../components/news-card.jsx";
import useNews from "../data/use-news.js";

const NewsPage = () => {
  const news = useNews();
  const [firstNews, ...restNews] = news;

  return (
    <Page className="qp-page page-news">
      <QpHero tile={{ icon: "news", tone: "green" }} title="Tin tức" desc="Tin tức, sự kiện mới nhất của xã" />
      <QpBody>
        {news.length === 0 && <QpLoading />}
        <div className="news-list">
          {firstNews && <NewsCard item={firstNews} featured />}
          {restNews.map((item) => (
            <NewsCard key={item.id} item={item} />
          ))}
        </div>
      </QpBody>
    </Page>
  );
};

export default NewsPage;
