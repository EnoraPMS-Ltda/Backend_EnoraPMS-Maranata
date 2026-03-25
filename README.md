<p align="center">
  <a href="https://portifolio-jhonweyffer-itavczkzp-jhonatasweyffers-projects.vercel.app/" target="blank"><img src="https://i.pinimg.com/736x/55/ee/9b/55ee9b79bf691cf7497e2cc595b3ccfc.jpg" width="120" alt="SolimõesPMS Logo" /></a>
</p>

[circleci-image]: https://img.shields.io/circleci/build/github/nestjs/nest/master?token=abc123def456
[circleci-url]: https://circleci.com/gh/nestjs/nest

<p align="center">O sistema <a href="#" target="_blank">SolimõesPMS</a> foi criado para a gerenciamento de Hoteis, Pousadas e Moteis.</p>
<p align="center">  
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/v/@nestjs/core.svg" alt="NPM Version" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/l/@nestjs/core.svg" alt="Package License" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/dm/@nestjs/common.svg" alt="NPM Downloads" /></a>
<a href="https://circleci.com/gh/nestjs/nest" target="_blank"><img src="https://img.shields.io/circleci/build/github/nestjs/nest/master" alt="CircleCI" /></a>
<a href="https://discord.gg/G7Qnnhy" target="_blank"><img src="https://img.shields.io/badge/discord-online-brightgreen.svg" alt="Discord"/></a>
<a href="https://opencollective.com/nest#backer" target="_blank"><img src="https://opencollective.com/nest/backers/badge.svg" alt="Backers on Open Collective" /></a>
<a href="https://opencollective.com/nest#sponsor" target="_blank"><img src="https://opencollective.com/nest/sponsors/badge.svg" alt="Sponsors on Open Collective" /></a>
<a href="https://picpay.me/" target="_blank"><img src="https://img.shields.io/badge/Donate-PicPay-21C25E.svg" alt="Donate PicPay"/></a>
<a href="https://opencollective.com/nest#sponsor"  target="_blank"><img src="https://img.shields.io/badge/Support%20us-Open%20Collective-41B883.svg" alt="Support us"></a>
<a href="https://twitter.com/nestframework" target="_blank"><img src="https://img.shields.io/twitter/follow/nestframework.svg?style=social&label=Follow" alt="Follow us on Twitter"></a>
</p>
  <!--[![Backers on Open Collective](https://opencollective.com/nest/backers/badge.svg)](https://opencollective.com/nest#backer)
  [![Sponsors on Open Collective](https://opencollective.com/nest/sponsors/badge.svg)](https://opencollective.com/nest#sponsor)-->

## Descrição

Projeto Backend do Solimões PMS criado em [Nest](https://nestjs.com/).

## 1 - Configuração do projeto
Inicie a instalação dos modulos:
```bash
$ npm install
```

## 2 - Configuração de Ambiente .env
Crie um aquivo chamado .env e adicione as variaveis:
```bash
# URL do Banco de Dados
DATABASE_URL="postgresql://postgres:admin123@localhost:5432/SLM-SolimoesPMS"

# Configurações do JWT
JWT_SECRET=colocar_um_segredo_super_forte_muito_grande_e_complexo_123
JWT_EXPIRES_IN=12h
```
Ou execute esse comando na raiz do projeto:
```bash
cp .env.example .env
```

## 3 - Criar banco de Dados Prisma
Execute esse comando na raiz do projeto para criar as tabelas:
```bash
$ npx prisma migrate dev --name init
```

## 4 - Criar criar usuario

```bash
$ cd test
$ npx ts-node Criar_Usuario.ts
# Se nehum erro for exibido usuario criado
# clara.maria@solimoes.com
# 123456
```

## 5 - Comando para criar os quartos
Executar esse comando no banco de dados:
```bash
$ INSERT INTO "Room" ("number") VALUES ('01'), ('02'), ('03'), ('04'), ('05'), ('06'), ('07'), ('08'), ('09'), ('10'), ('11'), ('12'), ('13'), ('14'), ('15'), ('16'), ('17'), ('18'), ('19'), ('20'), ('21'), ('22'), ('23'), ('24'), ('25'), ('26'), ('27'), ('28'), ('29'), ('30'), ('31'), ('32');
```

## 6 - Compilar e executar o projeto
Execute um desses comandos para iniciar o projeto
```bash
# Melhor - Modo de Vigia de Ficheiros
$ npm run start:dev

# development
$ npm run start

# production mode
$ npm run start:prod
```

## Deployment

Quando você estiver pronto para implantar seu aplicativo NestJS em produção, há algumas etapas importantes que você pode seguir para garantir que ele seja executado da maneira mais eficiente possível. Confira o [deployment documentation](https://docs.nestjs.com/deployment) para mais informações.

Se você está procurando uma plataforma baseada em nuvem para implantar seu aplicativo NestJS, confira [Mau](https://mau.nestjs.com), nossa plataforma oficial para implantação de aplicativos NestJS na AWS. Mau torna a implantação simples e rápida, exigindo apenas algumas etapas simples:

```bash
$ npm install -g @nestjs/mau
$ mau deploy
```

Com o Mau, você pode implantar seu aplicativo com apenas alguns cliques, permitindo que você se concentre na construção de recursos em vez de no gerenciamento da infraestrutura.

## Resources

Check out a few resources that may come in handy when working with NestJS:

- Visit the [NestJS Documentation](https://docs.nestjs.com) to learn more about the framework.
- For questions and support, please visit our [Discord channel](https://discord.gg/G7Qnnhy).
- To dive deeper and get more hands-on experience, check out our official video [courses](https://courses.nestjs.com/).
- Deploy your application to AWS with the help of [NestJS Mau](https://mau.nestjs.com) in just a few clicks.
- Visualize your application graph and interact with the NestJS application in real-time using [NestJS Devtools](https://devtools.nestjs.com).
- Need help with your project (part-time to full-time)? Check out our official [enterprise support](https://enterprise.nestjs.com).
- To stay in the loop and get updates, follow us on [X](https://x.com/nestframework) and [LinkedIn](https://linkedin.com/company/nestjs).
- Looking for a job, or have a job to offer? Check out our official [Jobs board](https://jobs.nestjs.com).

## Support

Nest is an MIT-licensed open source project. It can grow thanks to the sponsors and support by the amazing backers. If you'd like to join them, please [read more here](https://docs.nestjs.com/support).

## Stay in touch

- Author - [Kamil Myśliwiec](https://twitter.com/kammysliwiec)
- Website - [https://nestjs.com](https://nestjs.com/)
- Twitter - [@nestframework](https://twitter.com/nestframework)

## License

Nest is [MIT licensed](https://github.com/nestjs/nest/blob/master/LICENSE).
