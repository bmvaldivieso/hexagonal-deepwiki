import { Body, Controller, Get, Post, Request, UploadedFiles, UseGuards, UseInterceptors, Delete, Param } from '@nestjs/common';
import { JwtAuthGuard } from '../../../../shared/guards/jwt-auth.guard';
import { GetSolicitudesUseCase } from '../../application/get-solicitudes.usecase';
import { CreateSolicitudUseCase } from '../../application/create-solicitud.usecase';
import { DeleteSolicitudUseCase } from '../../application/delete-solicitud.usecase';
import { CreateSolicitudDto } from '../dto/solicitud.dto';
import { FileFieldsInterceptor } from '@nestjs/platform-express';

@Controller('solicitudes')
export class SolicitudesController {
    constructor(
        private readonly getAllUseCase: GetSolicitudesUseCase,
        private readonly createUseCase: CreateSolicitudUseCase,
        private readonly deleteUseCase: DeleteSolicitudUseCase,
    ) { }

    @UseGuards(JwtAuthGuard)
    @Get()
    async getAll(@Request() req) {
        const { empresaId, uid } = req.user;
        return this.getAllUseCase.execute(empresaId, uid);
    }

    @Post()
    @UseGuards(JwtAuthGuard)
    @UseInterceptors(FileFieldsInterceptor([
        { name: 'adjuntos', maxCount: 5 }
    ]))
    async create(
        @Request() req,
        @Body() body: CreateSolicitudDto,
        @UploadedFiles() files: { adjuntos?: Express.Multer.File[] }
    ) {
        const { empresaId, uid } = req.user;
        return this.createUseCase.execute(
            empresaId,
            uid,
            body,
            files?.adjuntos
        );
    }

    @UseGuards(JwtAuthGuard)
    @Delete(':id')
    async delete(
        @Request() req,
        @Param('id') id: string
    ) {
        const { empresaId, uid } = req.user;
        return this.deleteUseCase.execute(empresaId, uid, id);
    }
}