const PROBLEMS = {
  1: 'Location is blocked for Solis Connect. Allow it in your browser or phone settings, then try again.',
  2: 'This device could not find where it is. Turn on location, then try again.',
  3: 'Finding your location took too long. Move near a window, then try again.'
};

// Where this device is now, never a remembered position. The browser asks for permission the first time.
export function currentPosition() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) { reject(new Error('This browser cannot share a location. Try another browser or your phone.')); return; }
    navigator.geolocation.getCurrentPosition(
      ({ coords: { latitude, longitude, accuracy } }) => resolve({ latitude, longitude, accuracy }),
      ({ code }) => reject(new Error(PROBLEMS[code])),
      { enableHighAccuracy: true, timeout: 15_000, maximumAge: 0 }
    );
  });
}
