import https from 'https';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.join(__dirname, '..', 'public', 'images');

const photos = {
  barberia: [
    {
      url: 'https://d375139ucebi94.cloudfront.net/region2/es/132099/logo/1bdb6b131b30473cabfe297b4d8421-gabriel-s-haircuts-barber-gall-logo-3ed39e6859b149a18e92bd2c640abf-booksy.jpeg',
      name: 'logo.jpeg'
    },
    {
      url: 'https://d375139ucebi94.cloudfront.net/region2/es/132099/biz_photo/a32e33d001a54d1088662378c80984-gabriel-s-haircuts-barber-gall-biz-photo-73921762f07d4bbb837d103e16cfe9-booksy.jpeg',
      name: 'local-1.jpeg'
    },
    {
      url: 'https://d375139ucebi94.cloudfront.net/region2/es/132099/biz_photo/7300cc075dc0441b80601a863c5108-gabriel-s-haircuts-barber-gall-biz-photo-ee765ce9922342f581f2257fac5478-booksy.jpeg',
      name: 'local-2.jpeg'
    },
    {
      url: 'https://d375139ucebi94.cloudfront.net/region2/es/132099/biz_photo/20282092',
      name: 'portada.jpeg'
    }
  ],
  cortes: [
    {
      url: 'https://d375139ucebi94.cloudfront.net/region2/es/132099/service_photos/85e43114618e46eca5f5092be2a488ac.jpeg',
      name: 'corte-1.jpeg'
    },
    {
      url: 'https://d375139ucebi94.cloudfront.net/region2/es/132099/service_photos/aeecccae99bc43ad97a11c6de06bd6c5.jpeg',
      name: 'corte-2.jpeg'
    },
    {
      url: 'https://d375139ucebi94.cloudfront.net/region2/es/132099/service_photos/ee1994d810dc410abcccf2f2202bae3b.jpeg',
      name: 'corte-3.jpeg'
    },
    {
      url: 'https://d375139ucebi94.cloudfront.net/region2/es/132099/service_photos/6b554a7066094d7cb247a4660f829a6b.jpeg',
      name: 'corte-4.jpeg'
    },
    {
      url: 'https://d375139ucebi94.cloudfront.net/region2/es/132099/service_photos/0938432e056a40eb9811ff9fd70d60c3.jpeg',
      name: 'corte-5.jpeg'
    },
    {
      url: 'https://d375139ucebi94.cloudfront.net/region2/es/132099/service_photos/7b21eff091f7474c9b0bdc51a2e6faaa.jpeg',
      name: 'corte-6.jpeg'
    },
    {
      url: 'https://d375139ucebi94.cloudfront.net/region2/es/132099/service_photos/2a571c94795048979e9a29d33d3c5e45.jpeg',
      name: 'corte-7.jpeg'
    },
    {
      url: 'https://d375139ucebi94.cloudfront.net/region2/es/132099/service_photos/f7e20b3c26eb457e9bc9881892df012a.jpeg',
      name: 'corte-8.jpeg'
    },
    {
      url: 'https://d375139ucebi94.cloudfront.net/region2/es/132099/service_photos/fe92091a1e224330a701e54679cd7665.jpeg',
      name: 'corte-9.jpeg'
    },
    {
      url: 'https://d375139ucebi94.cloudfront.net/region2/es/132099/service_photos/5a7049cf76cc432fb7732bb69946753c.jpeg',
      name: 'corte-10.jpeg'
    }
  ],
  equipo: [
    {
      url: 'https://d375139ucebi94.cloudfront.net/region2/es/132099/resource_photos/7a3c050c8d6440a3b3f7c8972c6b3b-gabriel-s-haircuts-barber-gall-esteban-bbcd4b7b69b94aa191ce8edc93eeb7-booksy.jpeg',
      name: 'esteban.jpeg'
    },
    {
      url: 'https://d375139ucebi94.cloudfront.net/region2/es/132099/resource_photos/0b68fcb8dd13460e9f5154d14f5ff2-gabriel-s-haircuts-barber-gall-alan-d252413604c14fbc8c78cce3801226-booksy.jpeg',
      name: 'alan.jpeg'
    },
    {
      url: 'https://d375139ucebi94.cloudfront.net/region2/es/132099/resource_photos/51c9a81f646048879a8f81b8e7148a-gabriel-s-haircuts-barber-gall-luis-397294cf91cf4502a432e5c4e9749a-booksy.jpeg',
      name: 'luis.jpeg'
    }
  ]
};

function downloadFile(url, destPath) {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(destPath);
    https.get(url, (response) => {
      if (response.statusCode === 301 || response.statusCode === 302) {
        file.close();
        fs.unlinkSync(destPath);
        return downloadFile(response.headers.location, destPath).then(resolve).catch(reject);
      }
      response.pipe(file);
      file.on('finish', () => {
        file.close();
        console.log(`  ✓ ${path.basename(destPath)}`);
        resolve();
      });
    }).on('error', (err) => {
      fs.unlinkSync(destPath);
      reject(err);
    });
  });
}

async function main() {
  for (const [category, items] of Object.entries(photos)) {
    const dir = path.join(publicDir, category);
    fs.mkdirSync(dir, { recursive: true });
    console.log(`\nDescargando ${category}...`);

    for (const item of items) {
      const destPath = path.join(dir, item.name);
      try {
        await downloadFile(item.url, destPath);
      } catch (err) {
        console.error(`  ✗ Error descargando ${item.name}: ${err.message}`);
      }
    }
  }
  console.log('\n¡Descarga completada!');
}

main();
