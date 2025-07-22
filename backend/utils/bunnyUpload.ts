import axios from 'axios';

const BUNNY_STORAGE_ZONE = 'survey-images';
const BUNNY_STORAGE_ACCESS_KEY = '003f3ca2-9deb-45d7-8abacfdc614d-6d39-4b95';
const BUNNY_STORAGE_ENDPOINT = 'https://storage.bunnycdn.com';
const BUNNY_PULL_ZONE_HOSTNAME = 'https://survey-cdn.b-cdn.net';

async function uploadImageToBunny(fileBuffer: Buffer, fileName: string): Promise<string> {
  const uploadUrl = `${BUNNY_STORAGE_ENDPOINT}/${BUNNY_STORAGE_ZONE}/${fileName}`;
  try {
    await axios.put(uploadUrl, fileBuffer, {
      headers: {
        AccessKey: BUNNY_STORAGE_ACCESS_KEY,
        'Content-Type': 'application/octet-stream',
      },
    });
    return `${BUNNY_PULL_ZONE_HOSTNAME}/${fileName}`;
  } catch (error) {
    console.error('Upload failed:', error);
    throw new Error('Failed to upload image to BunnyCDN');
  }
}

export { uploadImageToBunny };
