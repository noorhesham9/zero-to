import { Swiper, SwiperSlide } from "swiper/react";
import "swiper/css";
import "swiper/css/pagination";
import "./style.css";
import { Mousewheel, Pagination } from "swiper/modules";
import "./index.css";
import Home from "./components/home/Home";
import Header from "./components/header/Header";
import Footer from "./components/footer/Footer";
import AboutUs from "./components/aboutUs/AboutUs";
import { useEffect, useImperativeHandle, useRef, useState } from "react";
import OurPhilosophy from "./components/OurPhilosophy/OurPhilosophy";
import LatestProjects from "./components/LatestProjects/LatestProjects";
import Services from "./components/Servecies/Services";
import ContactUs from "./components/contactUS/ContactUs";
import BubblesScreenSaver from "./components/home/BubblesScreenSaver";
import Intro from "./components/intro/intro";
import Pricing from "./components/Pricing/Pricing";

function App() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [visitedSlides, setVisitedSlides] = useState(new Set()); // Store visited slides
  // The intro ends once the page has loaded and has been shown for 1.5 s.
  const [introReady, setIntroReady] = useState(false);
  // Section images load when their slide is reached, or in the background
  // a few seconds after the page has loaded, so they never delay first load.
  const [preloadImages, setPreloadImages] = useState(false);
  const loadImages = (index) => preloadImages || activeIndex >= index;

  useEffect(() => {
    let loaded = false;
    let minTimeElapsed = false;
    const endIntroWhenReady = () => {
      if (loaded && minTimeElapsed) setIntroReady(true);
    };
    const minTimer = setTimeout(() => {
      minTimeElapsed = true;
      endIntroWhenReady();
    }, Math.max(0, 1500 - performance.now())); // 1.5 s from page open
    let preloadTimer;
    const handleLoad = () => {
      loaded = true;
      endIntroWhenReady();
      preloadTimer = setTimeout(() => setPreloadImages(true), 3000);
    };

    if (document.readyState === "complete") {
      handleLoad();
    } else {
      window.addEventListener("load", handleLoad);
    }

    return () => {
      clearTimeout(minTimer);
      clearTimeout(preloadTimer);
      window.removeEventListener("load", handleLoad);
    };
  }, []);
  const sectionNames = [
    "HOME",
    "ABOUT US",
    "PHILOSOPHY",
    "LATEST PROJECTS",
    "SERVICES",
    // "PRICING",
    "CONTACT",
  ];

  const sectionNames2 = [
    "Home",
    "About Us",
    "Philosophy",
    "Latest Projects",
    "Services",
    // "Pricing",
    "Contact",
  ];
  const swiperRef = useRef(null);
  const goToSlide = (index) => {
    if (swiperRef.current && swiperRef.current.slideTo) {
      swiperRef.current.slideTo(index); // 0-based
    }
  };
  // useImperativeHandle(ref, () => ({
  //   goToSlide: (index) => {
  //     swiperRef.current?.swiper?.slideTo(index);
  //   }
  // }));
  return (
    <div
      style={{
        // position: "relative",
        height: "100%",
        overflow: "hidden",
        backgroundColor: "#1e1e1e",
      }}
    >
      <Intro ready={introReady} />
      <Header
        goToSlide={goToSlide}
        sectionNames={sectionNames2}
        slide={`Slide${activeIndex}`}
      />

      <Swiper
        className={`main-swiper indx${activeIndex}`}
        onSlideChange={(swiper) => {
          setActiveIndex(swiper.activeIndex);
          setVisitedSlides((prev) => new Set(prev).add(swiper.activeIndex));
        }}
        onSwiper={(swiperInstance) => {
          swiperRef.current = swiperInstance;
        }}
        style={{
          height: "calc(100% - 70px)",
          width: "100%",
          overflow: "hidden",
          margin: "70px 0 0 0",
        }}
        direction={"vertical"}
        slidesPerView={1}
        speed={1100}
        mousewheel={true}
        pagination={{
          clickable: true,
          renderBullet: function (index, className) {
            return `<div class="${className} main-swiperbullets ">
                        <div class="dot">
                         <div class="dot2"></div>
                        </div>
                       
                        <span class="text">${sectionNames[index]}</span>
                    </div>`;
          },
        }}
        modules={[Mousewheel, Pagination]}
      >
        <SwiperSlide>
          <Home />
        </SwiperSlide>
        <SwiperSlide>
          <AboutUs
            visitedSlides={visitedSlides}
            activeIndex={activeIndex}
            loadImages={loadImages(1)}
          />
        </SwiperSlide>
        <SwiperSlide>
          <OurPhilosophy
            visitedSlides={visitedSlides}
            activeIndex={activeIndex}
            loadImages={loadImages(2)}
          />
        </SwiperSlide>
        <SwiperSlide>
          <LatestProjects
            visitedSlides={visitedSlides}
            activeIndex={activeIndex}
            loadImages={loadImages(3)}
          />
        </SwiperSlide>
        <SwiperSlide>
          <Services
            visitedSlides={visitedSlides}
            activeIndex={activeIndex}
            loadImages={loadImages(4)}
          />
        </SwiperSlide>
        {/* <SwiperSlide>
          <Pricing visitedSlides={visitedSlides} activeIndex={activeIndex} />
        </SwiperSlide> */}
        <SwiperSlide>
          <ContactUs
            visitedSlides={visitedSlides}
            activeIndex={activeIndex}
            loadImages={loadImages(5)}
          />
        </SwiperSlide>
      </Swiper>
      <Footer slide={`Slide${activeIndex}`} />
    </div>
  );
}

export default App;
