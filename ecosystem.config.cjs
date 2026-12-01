module.exports = {
    apps: [
        {
            name: 'dashboard',
            cwd: __dirname,
            script: 'dist/dashboard/server/server.mjs',
            env: {
                NODE_ENV: 'production',
                HOST: '127.0.0.1',
                PORT: '3500',
            },
        },
    ],
};
