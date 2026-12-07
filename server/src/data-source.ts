import { DataSource } from 'typeorm';

export default new DataSource({
  type: process.env.DB_TYPE as 'mariadb',
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  username: process.env.DB_USERNAME,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_DATABASE,
  entities: [import.meta.dirname + '/**/*.entity{.ts,.js}'],
  migrations: [import.meta.dirname + '/core/migrations/*{.ts,.js}'],
  synchronize: false,
});
