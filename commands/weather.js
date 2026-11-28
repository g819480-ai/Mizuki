
'use strict';

const https = require('https');

function getJSON(url) {
    return new Promise((resolve, reject) => {
        https.get(url, { timeout: 15000 }, response => {
            let body = '';

            response.on('data', chunk => body += chunk);
            response.on('end', () => {
                try {
                    if (response.statusCode !== 200) {
                        return reject(new Error('Weather service unavailable'));
                    }
                    resolve(JSON.parse(body));
                } catch (error) {
                    reject(error);
                }
            });
        }).on('error', reject);
    });
}

module.exports = {
    name: 'weather',
    aliases: ['forecast'],
    description: 'Check current weather for a location',

    async execute({ args, reply }) {
        const city = args?.join(' ').trim();

        if (!city) {
            return await reply(
`╭━━〔 ✦ SCANTY MD BOT ✦ 〕━━╮

        🌤️ *WEATHER REPORT*

━━━━━━━━━━━━━━━━━━━━

  Usage: .weather Accra

  Example:
  .weather London
  .weather Kumasi
  .weather Lagos

━━━━━━━━━━━━━━━━━━━━

  💎 SCANTY MD BOT
╰━━━━━━━━━━━━━━━━━━━━╯`
            );
        }

        try {
            const geoURL = new URL(
                'https://geocoding-api.open-meteo.com/v1/search'
            );

            geoURL.search = new URLSearchParams({
                name: city,
                count: '1',
                language: 'en',
                format: 'json'
            }).toString();

            const geo = await getJSON(geoURL);

            if (!geo.results?.length) {
                return await reply(`❌ Location "${city}" was not found.`);
            }

            const place = geo.results[0];

            const weatherURL = new URL(
                'https://api.open-meteo.com/v1/forecast'
            );

            weatherURL.search = new URLSearchParams({
                latitude: String(place.latitude),
                longitude: String(place.longitude),
                current: 'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m',
                timezone: 'auto'
            }).toString();

            const data = await getJSON(weatherURL);
            const current = data.current;

            const conditions = {
                0: 'Clear sky',
                1: 'Mainly clear',
                2: 'Partly cloudy',
                3: 'Overcast',
                45: 'Foggy',
                48: 'Rime fog',
                51: 'Light drizzle',
                53: 'Moderate drizzle',
                55: 'Heavy drizzle',
                61: 'Light rain',
                63: 'Moderate rain',
                65: 'Heavy rain',
                71: 'Light snow',
                73: 'Moderate snow',
                75: 'Heavy snow',
                80: 'Rain showers',
                81: 'Moderate rain showers',
                82: 'Heavy rain showers',
                95: 'Thunderstorm',
                96: 'Thunderstorm with hail',
                99: 'Heavy thunderstorm with hail'
            };

            const condition =
                conditions[current.weather_code] || 'Unknown conditions';

            const location = [
                place.name,
                place.admin1,
                place.country
            ].filter(Boolean).join(', ');

            await reply(
`╭━━〔 ✦ SCANTY MD BOT ✦ 〕━━╮

        🌤️ *WEATHER REPORT*

━━━━━━━━━━━━━━━━━━━━

  📍 Location: ${location}

  🌡️ Temperature: ${current.temperature_2m}°C
  🤔 Feels like: ${current.apparent_temperature}°C
  ☁️ Condition: ${condition}
  💧 Humidity: ${current.relative_humidity_2m}%
  🌧️ Precipitation: ${current.precipitation} mm
  💨 Wind speed: ${current.wind_speed_10m} km/h

━━━━━━━━━━━━━━━━━━━━

  💎 *SCANTY MD BOT*

       _Your weather assistant_

╰━━━━━━━━━━━━━━━━━━━━╯`
            );

        } catch (error) {
            console.error('[WEATHER COMMAND]', error);
            await reply('❌ Weather service unavailable. Please try again later.');
        }
    }
};
