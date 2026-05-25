// import { io } from 'socket.io-client'

// export function connectBackend() {
//   return io('http://localhost:3000')
// }

export async function getDashboard(lat, lon) {

  const response =
    await fetch(
      `http://localhost:3000/dashboard?lat=${lat}&lon=${lon}`
    )

  return await response.json()
}