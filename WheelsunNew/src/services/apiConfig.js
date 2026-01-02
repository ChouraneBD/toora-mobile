// apiConfig.js - DÉTECTION AUTOMATIQUE SIMPLE
import axios from 'axios';

// Liste des URLs possibles (à tester dans cet ordre)
const POSSIBLE_URLS = [
  'http://localhost:5000',          // 1. Émulateur iOS
  'http://20.30.0.184:5000',
  'http://10.0.2.2:5000',           // 2. Émulateur Android
  'http://192.168.1.17:5000',       // 3. Ton IP actuelle
  'http://192.168.1.18:5000',       // 4. Ancienne IP
  'http://192.168.1.46:5000',
  'http://20.30.1.6:5000',
  'http://20.31.0.127:5000',
  'http://192.168.1.66:5000',
  
];

let detectedUrl = null;
let detectionInProgress = false;

/**
 * Détecte automatiquement l'URL du backend
 */
export const detectBackendUrl = async () => {
  if (detectedUrl) return detectedUrl;
  if (detectionInProgress) {
    // Attendre que la détection en cours se termine
    await new Promise(resolve => setTimeout(resolve, 1000));
    return detectedUrl || POSSIBLE_URLS[0];
  }
  
  detectionInProgress = true;
  console.log('🔍 Détection automatique du backend...');
  
  for (const url of POSSIBLE_URLS) {
    try {
      console.log(`   Test: ${url}`);
      
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 2000);
      
      const response = await fetch(`${url}/`, {
        signal: controller.signal,
        method: 'GET',
        headers: { 'Accept': 'application/json' }
      });
      
      clearTimeout(timeoutId);
      
      if (response.ok) {
        const data = await response.json();
        if (data.message && data.message.includes('API Wheelsun')) {
          console.log(`✅ Backend détecté: ${url}`);
          detectedUrl = url;
          detectionInProgress = false;
          return url;
        }
      }
    } catch (error) {
      // URL non accessible, passe à la suivante
      if (error.name !== 'AbortError') {
        console.log(`   ❌ ${url}: ${error.message}`);
      }
    }
  }
  
  console.log('⚠️  Backend non trouvé, utilisation par défaut');
  detectedUrl = POSSIBLE_URLS[0];
  detectionInProgress = false;
  return POSSIBLE_URLS[0];
};

/**
 * Retourne l'URL du backend
 */
export const getApiUrl = async () => {
  return await detectBackendUrl();
};

/**
 * Réinitialise la détection (changement de réseau)
 */
export const resetDetection = () => {
  detectedUrl = null;
  console.log('🔄 Détection réinitialisée');
};

export default { getApiUrl, resetDetection };