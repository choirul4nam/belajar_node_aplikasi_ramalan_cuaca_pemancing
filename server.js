import express from 'express'
import cors from 'cors'
import { parseStringPromise } from 'xml2js';

const app = express()



app.use(cors())

app.get('/dashboard', async (req, res) => {

  try {

    const { lat, lon } = req.query

    if (!lat || !lon) {

      return res.status(400).json({
        error: 'Latitude dan longitude wajib'
      })
    }

    const weatherResponse =
      await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m&hourly=temperature_2m,wind_speed_10m,pressure_msl,precipitation&timezone=auto`
      )

    const marineResponse =
      await fetch(
        `https://marine-api.open-meteo.com/v1/marine?latitude=${lat}&longitude=${lon}&hourly=wave_height`
      )

    const weatherData =
      await weatherResponse.json()

    const marineData =
      await marineResponse.json()

    const currentWave = marineData.hourly.wave_height[0];
    let aiAdvice = "Kondisi sangat ideal untuk memancing.";

    if (currentWave > 2) {
      aiAdvice = "⚠️ Bahaya: Gelombang mencapai " + currentWave + "m. Tidak disarankan melaut. Angin kencang terdeteksi.";
    } else if (currentWave > 1) {
      aiAdvice = "Waspada: Gelombang sedang. Gunakan kapal besar dan tetap di dekat pesisir.";
    }
    
    res.json({

      current:
        weatherData.current,

      forecast: {

        time:
          weatherData.hourly.time,

        temperature:
          weatherData.hourly.temperature_2m,

        wind:
          weatherData.hourly.wind_speed_10m,

        pressure:
          weatherData.hourly.pressure_msl,

        rain:
          weatherData.hourly.precipitation,

        wave:
          marineData.hourly.wave_height
      },

      warning: {

        status:
          marineData.hourly.wave_height[0] > 2,

        message:
          marineData.hourly.wave_height[0] > 2
            ? 'Gelombang tinggi'
            : 'Kondisi laut aman'
      },

      ai_analysis: aiAdvice        
    })

  } catch (error) {

    console.error(error)

    res.status(500).json({
      error: error.message
    })
  }
})

app.listen(3000, () => {

  console.log('Server running on http://localhost:3000')
})