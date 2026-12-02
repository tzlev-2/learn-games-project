import { createServer } from 'vite';

// Vite טוען את אותה ליבה טהורה שהאפליקציה בודקת, כולל ה-barrel של הקיט.
const server = await createServer({
	server: { middlewareMode: true, open: false },
	appType: 'custom'
});
try {
	const { auditDefaultAssets } = await server.ssrLoadModule('/src/lib/content/audit.ts');
	const result = auditDefaultAssets();
	if (result.isErr()) {
		console.error(JSON.stringify({ error: result.error }));
		process.exitCode = 1;
	} else {
		console.log(
			JSON.stringify(
				{ ...result.value, scope: 'manifest-only', semanticReviewRequired: true },
				null,
				2
			)
		);
	}
} finally {
	await server.close();
}
