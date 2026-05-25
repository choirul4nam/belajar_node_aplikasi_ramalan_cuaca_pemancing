<template>
  <div class="app-wrapper">
    <header class="topbar">
      <div class="topbar-left">
        <div class="logo">🌊</div>
        <div>
          <h1>Ramalan Cuaca Pemancing</h1>
          <p>Real-time Marine Dashboard</p>
        </div>
      </div>

      <div class="topbar-right">
        <div class="city-info">
          <span class="city-name">{{ city }}</span>
          <span class="coords">{{ location }}</span>
        </div>
      </div>
    </header>

    <div v-if="loading" class="loading-container">
      <div class="spinner"></div>
      <p>Mengambil data cuaca...</p>
    </div>

    <template v-else>
      <section class="stats-grid">
        <div class="stat-card">
          <div class="card-icon temp-icon">🌡️</div>
          <div class="card-content">
            <span class="label">Temperature</span>
            <span class="value">{{ current.temperature_2m }}<small>°C</small></span>
          </div>
        </div>

        <div class="stat-card">
          <div class="card-icon wind-icon">💨</div>
          <div class="card-content">
            <span class="label">Wind Speed</span>
            <span class="value">{{ currentWind }}<small> m/s</small></span>
          </div>
        </div>

        <div class="stat-card">
          <div class="card-icon press-icon">⬇️</div>
          <div class="card-content">
            <span class="label">Pressure</span>
            <span class="value">{{ currentPressure }}<small> hPa</small></span>
          </div>
        </div>

        <div class="stat-card">
          <div class="card-icon rain-icon">🌧️</div>
          <div class="card-content">
            <span class="label">Rainfall</span>
            <span class="value">{{ currentRain }}<small> mm</small></span>
          </div>
        </div>

        <div class="stat-card">
          <div class="card-icon wave-icon">🌊</div>
          <div class="card-content">
            <span class="label">Wave Height</span>
            <span class="value">{{ currentWave }}<small> m</small></span>
          </div>
        </div>
      </section>

      <section :class="['alert-banner', warning.status ? 'danger' : 'safe']">
        <div class="alert-icon">⚠️</div>
        <div class="alert-text">
          <strong>Peringatan: {{ warning.status ? 'Gelombang Tinggi' : 'Kondisi Aman' }}</strong>
          <p>{{ warning.message }}</p>
        </div>
      </section>

      <section class="ai-recommendation">
        <div class="ai-header">
          <!-- <span class="ai-icon">🤖</span> -->
          <h3>Fishing Recommendation</h3>
        </div>
        <div>
          <p>{{ ai_analysis }}</p>
        </div>
      </section>

      <section class="chart-section">
        <div class="section-header">
          <h3>📈 Tren Cuaca & Gelombang (12 Jam)</h3>
        </div>
        <div class="chart-container">
          <canvas id="weatherChart"></canvas>
        </div>
      </section>      

      <section class="forecast-section">
        <div class="section-header">
          <h3>📅 Detailed Forecast</h3>
        </div>
        <div class="table-container">
          <table class="forecast-table">
            <thead>
              <tr>
                <th>Time</th>
                <th>Temp (°C)</th>
                <th>Wind (m/s)</th>
                <th>Pressure (hPa)</th>
                <th>Rain (mm)</th>
                <th>Wave (m)</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(time, index) in forecast.time.slice(0, getCurrentHourIndex() !== -1 ? getCurrentHourIndex() + 1 : 12)" :key="index">
                <td>{{ formatHour(time) }}</td>
                <td>{{ forecast.temperature[index] }}</td>
                <td>{{ forecast.wind[index] }}</td>
                <td>{{ forecast.pressure[index] }}</td>
                <td>{{ forecast.rain[index] }}</td>
                <td>{{ forecast.wave[index] }}</td>
                <td>
                  <span :class="['badge', getStatusClass(forecast.wave[index])]">
                    {{ getStatusText(forecast.wave[index]) }}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </template>
  </div>
</template>

<script>
import { Chart, registerables } from 'chart.js';
Chart.register(...registerables);
export default {

  data() {

    return {

      loading: true,

      location: 'Mengambil lokasi...',

      city: 'Mengambil data kota',

      latitude: null,
      longitude: null,

      current: {},

      forecast: {
        time: [],
        temperature: [],
        wind: [],
        pressure: [],
        rain: [],
        wave: []
      },

      warning: {
        status: false,
        message: ''
      },

      ai_analysis: '',

      refreshInterval: null,
      chartInstance: null
    }
  },

  computed: {
  
    currentIndex() {
      if (!this.forecast.time || this.forecast.time.length === 0) return 0;
      
      const now = new Date();
      const currentHour = now.getHours();

      // Cari indeks yang jamnya sama dengan jam sekarang
      const index = this.forecast.time.findIndex(t => {
        const forecastDate = new Date(t);
        return forecastDate.getHours() === currentHour;
      });

      // Jika tidak ketemu (atau API belum update), kembalikan 0 atau indeks terakhir
      return index !== -1 ? index : 0;
    },

    currentWind() {
      return this.forecast.wind[this.currentIndex] || 0;
    },

    currentRain() {
      return this.forecast.rain[this.currentIndex] || 0;
    },

    currentWave() {
      return this.forecast.wave[this.currentIndex] || 0;
    },

    currentPressure() {
      return this.forecast.pressure[this.currentIndex] || 0;
    }

    
  },

  methods: {
    getCurrentHourIndex() {
      const now = new Date();
      const currentHour = now.getHours(); // Mendapatkan jam sekarang (0-23)

      // Mencari indeks di forecast.time yang jamnya cocok dengan jam sekarang
      return this.forecast.time.findIndex(t => {
        const forecastDate = new Date(t);
        return forecastDate.getHours() === currentHour;
      });
    },

    renderChart() {
      const ctx = document.getElementById('weatherChart');
      
      // Hancurkan chart lama jika ada sebelum membuat baru (untuk refresh data)
      if (this.chartInstance) {
        this.chartInstance.destroy();
      }

      const lastIndex = this.getCurrentHourIndex();

      const sliceEnd = lastIndex !== -1 ? lastIndex + 1 : 12;
      const labels = this.forecast.time.slice(0, sliceEnd).map(t => this.formatHour(t));
      const tempData = this.forecast.temperature.slice(0, sliceEnd);
      const waveData = this.forecast.wave.slice(0, sliceEnd);

      this.chartInstance = new Chart(ctx, {
        type: 'line',
        data: {
          labels: labels,
          datasets: [
            {
              label: 'Suhu (°C)',
              data: tempData,
              borderColor: '#ef4444',
              backgroundColor: 'rgba(239, 68, 68, 0.1)',
              yAxisID: 'y',
              tension: 0.4,
              fill: true
            },
            {
              label: 'Tinggi Gelombang (m)',
              data: waveData,
              borderColor: '#3b82f6',
              backgroundColor: 'rgba(59, 130, 246, 0.1)',
              yAxisID: 'y1',
              tension: 0.4,
              fill: true
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          interaction: {
            mode: 'index',
            intersect: false,
          },
          scales: {
            y: {
              type: 'linear',
              display: true,
              position: 'left',
              title: { display: true, text: 'Suhu (°C)' }
            },
            y1: {
              type: 'linear',
              display: true,
              position: 'right',
              grid: { drawOnChartArea: false },
              title: { display: true, text: 'Gelombang (m)' }
            }
          }
        }
      });
    },
    
    getStatusClass(waveHeight) {
      if (waveHeight > 2.5) return 'badge-danger';
      if (waveHeight > 1.5) return 'badge-warning';
      return 'badge-safe';
    },
    getStatusText(waveHeight) {
      if (waveHeight > 2.5) return 'Bahaya';
      if (waveHeight > 1.5) return 'Waspada';
      return 'Aman';
    },

    async getDataCity() {
      try {        
        const position = await new Promise((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject);
        });

        this.latitude = position.coords.latitude;
        this.longitude = position.coords.longitude;
        
        const response = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=json&lat=${this.latitude}&lon=${this.longitude}`
        );

        if (!response.ok) throw new Error("Gagal mengambil data lokasi");
        
        const data = await response.json();        
        
        const address = data.address;
        this.city = address.city || address.town || address.village || address.suburb || 'Kota Tidak Ditemukan';
        

      } catch (error) {
        console.error("Terjadi kesalahan:", error.message);        
        this.city = "Gagal memuat lokasi";
      }
    },

    async getLocation() {

      return new Promise((resolve, reject) => {

        navigator.geolocation.getCurrentPosition(

          (position) => {
            

            this.latitude =
              position.coords.latitude

            this.longitude =
              position.coords.longitude          

            this.location =
              `${this.latitude.toFixed(4)}, ${this.longitude.toFixed(4)}`

            resolve()
          },

          (error) => {

            reject(error)
          }
        )
      })
    },

    async fetchDashboard() {

      try {

        const response =
          await fetch(
            `http://localhost:3000/dashboard?lat=${this.latitude}&lon=${this.longitude}`
          )

        const data =
          await response.json()

        this.current =
          data.current

        this.forecast =
          data.forecast

        this.warning =
          data.warning

        this.ai_analysis =
          data.ai_analysis

      } catch (err) {

        console.error(err)
      }
    },

    formatHour(time) {

      return new Date(time)
        .toLocaleTimeString(
          'id-ID',
          {
            hour: '2-digit',
            minute: '2-digit'
          }
        )
    }
  },

  async mounted() {

    try {

      await this.getLocation()

      await this.fetchDashboard()

      await this.getDataCity()

      this.loading = false
      
      this.$nextTick(() => {
        this.renderChart();
      });
      this.refreshInterval =
        setInterval(() => {

          this.fetchDashboard()

        }, 60000)

    } catch (err) {

      console.error(err)

      alert(
        'Gagal mengambil lokasi browser.'
      )
    }
  },

  beforeUnmount() {

    clearInterval(this.refreshInterval)
  }
}
</script>

<style scoped>
.app-wrapper {
  max-width: 1200px;
  margin: 0 auto;
  padding: 2rem;
  background-color: #f8fafc; /* Latar terang sesuai gambar */
  color: #1e293b;
  min-height: 100vh;
}

/* HEADER */
.topbar {
  display: flex;
  justify-content: space-between;
  margin-bottom: 2rem;
}
.topbar-left h1 { font-size: 1.5rem; color: #0f172a; }
.city-info { text-align: right; }
.city-name { display: block; font-weight: bold; font-size: 1.2rem; }
.coords { font-size: 0.8rem; color: #64748b; }

/* STATS CARDS */
.stats-grid {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 1rem;
  margin-bottom: 2rem;
}
.stat-card {
  background: white;
  padding: 1.5rem;
  border-radius: 12px;
  border: 1px solid #e2e8f0;
  display: flex;
  align-items: center;
  gap: 1rem;
}
.label { display: block; font-size: 0.8rem; color: #64748b; }
.value { display: block; font-size: 1.5rem; font-weight: bold; }

/* ALERT BANNER */
.alert-banner {
  padding: 1rem 1.5rem;
  border-radius: 12px;
  display: flex;
  gap: 1rem;
  margin-bottom: 2rem;
  border-left: 5px solid;
}
.alert-banner.danger { background: #fef2f2; border-color: #ef4444; color: #991b1b; }
.alert-banner.safe { background: #f0fdf4; border-color: #22c55e; color: #166534; }

/* AI BOX */
.ai-recommendation {
  background: #eff6ff;
  border: 1px solid #bfdbfe;
  border-radius: 12px;
  padding: 1.5rem;
  margin-bottom: 2rem;
}
.ai-header { display: flex; gap: 0.5rem; margin-bottom: 0.5rem; color: #1e40af; }

/* TABLE */
.forecast-table {
  width: 100%;
  border-collapse: collapse;
  background: white;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 1px 3px rgba(0,0,0,0.1);
}
.forecast-table th, .forecast-table td {
  padding: 1rem;
  text-align: left;
  border-bottom: 1px solid #e2e8f0;
}
.forecast-table th { background: #f8fafc; font-weight: 600; }

/* BADGES */
.badge { padding: 4px 12px; border-radius: 20px; font-size: 0.8rem; font-weight: bold; }
.badge-safe { background: #dcfce7; color: #166534; }
.badge-warning { background: #fef9c3; color: #854d0e; }
.badge-danger { background: #fee2e2; color: #991b1b; }
.chart-section {
  background: white;
  border-radius: 12px;
  padding: 1.5rem;
  margin-bottom: 2rem;
  border: 1px solid #e2e8f0;
  box-shadow: 0 1px 3px rgba(0,0,0,0.05);
}

.chart-container {
  height: 300px; /* Tentukan tinggi chart */
  position: relative;
}

.section-header {
  margin-bottom: 1rem;
}

.section-header h3 {
  font-size: 1.1rem;
  color: #1e293b;
}
</style>