import { ApolloClient, InMemoryCache, HttpLink } from '@apollo/client';
import { GRAPHQL_URL } from './config';

// Create the Client
const client = new ApolloClient({
    link: new HttpLink({
        uri: GRAPHQL_URL, // http://192.168.31.24:4000
    }),
    cache: new InMemoryCache(),
    defaultOptions: {
        watchQuery: {
            fetchPolicy: 'network-only', // For realtime-ish feeling
        },
    },
});

console.log('🚀 Apollo Client initialized at:', GRAPHQL_URL);

export default client;
