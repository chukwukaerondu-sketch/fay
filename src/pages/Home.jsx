
import React from 'react'
import { Helmet } from 'react-helmet-async'
import Banner from '../components/Banner'
import Categories from '../components/Categories'

const Home = () => {
  return (
    <>
      <Helmet>
        <title>Fay'sParfique | Affordable Luxury Fragrances</title>
        <meta
          name="description"
          content="Discover beautiful, affordable fragrances at Fay'sParfique. Find your signature scent and enjoy swift delivery."
        />
      </Helmet>

      <main className="min-h-screen bg-[#F8F6F1]">
        {/* Hero Banner */}
        <Banner />
        <Categories/>

        {/* More homepage sections will go here */}
      </main>
    </>
  )
}

export default Home
