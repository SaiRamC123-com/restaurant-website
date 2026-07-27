import Hero from '../components/Hero.jsx'
import MenuGrid from '../components/MenuGrid.jsx'
import Gallery from '../components/Gallery.jsx'
import Testimonials from '../components/Testimonials.jsx'
import ReservationForm from '../components/ReservationForm.jsx'
import About from '../components/About.jsx'

export default function Home() {
  return (
    <>
      <Hero />
      <MenuGrid />
      <Gallery />
      <Testimonials />
      <ReservationForm />
      <About />
    </>
  )
}