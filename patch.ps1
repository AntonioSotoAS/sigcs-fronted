$content = @"
import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { Usuario } from './entities/usuario.entity';
import { CreateUsuarioDto } from './dto/create-usuario.dto';
import { UpdateUsuarioDto } from './dto/update-usuario.dto';
import { Rol } from '../rol/entities/rol.entity';

@Injectable()
export class UsuarioService {
  constructor(
    @InjectRepository(Usuario)
    private readonly usuarioRepository: Repository<Usuario>,
  ) {}

  async create(createUsuarioDto: CreateUsuarioDto): Promise<Usuario> {
    const { password, rolId, areaId, ...userData } = createUsuarioDto;

    // Hash the password
    const passwordHash = await bcrypt.hash(password, 10);

    const newUsuario = this.usuarioRepository.create({
      ...userData,
      password: passwordHash,
      rol: { id: rolId } as Rol,
      ...(areaId ? { area: { id: areaId } as any } : {}),
    });

    try {
      const savedUsuario = await this.usuarioRepository.save(newUsuario);
      // Remove password from returned object
      delete (savedUsuario as any).password;
      return savedUsuario;
    } catch (error) {
      if (error.code === 'ER_DUP_ENTRY') {
        throw new ConflictException('DNI o Correo Institucional ya existe.');
      }
      throw error;
    }
  }

  async findAll(): Promise<Usuario[]> {
    return this.usuarioRepository.find({
      relations: { rol: true },
    });
  }

  async findOne(id: number): Promise<Usuario> {
    const usuario = await this.usuarioRepository.findOne({
      where: { id },
      relations: { rol: true },
    });
    
    if (!usuario) {
      throw new NotFoundException(`Usuario con id ${id} no encontrado.`);
    }
    return usuario;
  }

  // Método usado internamente para auth (necesita el password que está marcado con select: false)
  async findByCorreoWithPassword(correoInstitucional: string): Promise<Usuario | null> {
    return this.usuarioRepository.findOne({
      where: { correoInstitucional },
      select: { id: true, correoInstitucional: true, password: true, activo: true, nombres: true, apellidoPaterno: true, apellidoMaterno: true },
      relations: { rol: true },
    });
  }

  async update(id: number, updateUsuarioDto: UpdateUsuarioDto): Promise<Usuario> {
    const usuario = await this.findOne(id);
    
    const { rolId, areaId, ...updateData } = updateUsuarioDto;
    
    Object.assign(usuario, updateData);
    if (rolId) {
      usuario.rol = { id: rolId } as Rol;
    }
    if (areaId !== undefined) {
      usuario.area = areaId ? { id: areaId } as any : null;
    }

    try {
      return await this.usuarioRepository.save(usuario);
    } catch (error) {
      if (error.code === 'ER_DUP_ENTRY') {
        throw new ConflictException('DNI o Correo Institucional ya existe.');
      }
      throw error;
    }
  }

  async remove(id: number): Promise<void> {
    const usuario = await this.findOne(id);
    await this.usuarioRepository.remove(usuario);
  }
}
"@

$content | Set-Content -Path 'C:\Users\amontejo\Documents\sigcs-backend\src\usuario\usuario.service.ts' -Encoding UTF8
