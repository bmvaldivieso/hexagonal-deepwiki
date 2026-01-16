import { Body, Controller, Post, UseGuards, Get, Param, Patch, Request, UseInterceptors, UploadedFile } from '@nestjs/common';
import { RegisterDto } from '../../application/dto/register.dto';
import { CreateUserUseCase } from '../../application/create-user.usecase';
import { JwtAuthGuard } from '../../../../shared/guards/jwt-auth.guard';
import { UpdateUserDto } from '../../application/dto/update-user.dto';
import { GetUserUseCase } from '../../application/get-user.usecase';
import { UpdateUserUseCase } from '../../application/update-user.usecase';
import { FileInterceptor } from '@nestjs/platform-express';

@Controller('users')
export class UserController {
  constructor(
    private readonly createUserUseCase: CreateUserUseCase,
    private readonly getUserUseCase: GetUserUseCase,
    private readonly updateUserUseCase: UpdateUserUseCase,
  ) { }

  // Endpoint para verificar estado en listausers
  @Get('check-list/:cedula')
  async checkList(@Param('cedula') cedula: string) {
    return await this.createUserUseCase.checkListStatus(cedula);
  }

  // Endpoint para CARGAR los datos en la pantalla
  // GET http://localhost:3000/users/:uid
  @UseGuards(JwtAuthGuard)
  @Get(':uid')
  async getProfile(@Param('uid') uid: string) {
    return await this.getUserUseCase.execute(uid);
  }

  // Endpoint para registrar usuario con imagen
  @Post('register')
  @UseInterceptors(FileInterceptor('file'))
  async register(
    @Body() userData: RegisterDto,
    @UploadedFile() file?: Express.Multer.File
  ) {
    return await this.createUserUseCase.execute(userData, file);
  }

  @UseGuards(JwtAuthGuard)
  @Patch(':uid')
  @UseInterceptors(FileInterceptor('file'))
  async update(
    @Param('uid') uid: string,
    @Request() req,
    @Body() updateData: UpdateUserDto,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    const companyId = req.user.empresaId;

    return await this.updateUserUseCase.execute(
      companyId,
      uid,
      updateData,
      file,
    );
  }

}

/*
@Controller('users')
export class UserController {
  constructor(private readonly createUserUseCase: CreateUserUseCase) {}

  @Post()
  async create(@Body() dto: CreateUserDto) {
    const user = await this.createUserUseCase.execute(dto.name, dto.email);
    return { id: user.id, name: user.name, email: user.email };
  }
}*/
