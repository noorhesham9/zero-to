import Header from "./components/header/Header";
import Home from "./components/home/Home";
import LatestProjects from "./components/LatestProjects/LatestProjects";
import AboutUs from "./components/aboutUs/AboutUs";
import Services from "./components/Servecies/Services";
import ContactUs from "./components/contactUS/ContactUs";
import Footer from "./components/footer/Footer";

export default function App() {
  return (
    <>
      <a className="skip-link" href="#main">Skip to main content</a>
      <Header />
      <main id="main">
        <Home />
        <LatestProjects />
        <AboutUs />
        <Services />
        <ContactUs />
      </main>
      <Footer />
    </>
  );
}
