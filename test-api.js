async function run() {
    try {
        const res = await fetch('http://localhost:3001/api/translate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text: 'Hello, world!', targetLanguage: 'Spanish' }),
            signal: AbortSignal.timeout(10000)
        });

        console.log('Status:', res.status);
        console.log('OK:', res.ok);

        const text = await res.text();
        console.log('Raw response:', text);
    } catch (err) {
        console.error('Fetch failed:', err);
    }
}

run();
